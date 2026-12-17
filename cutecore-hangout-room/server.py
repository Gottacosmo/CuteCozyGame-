#!/usr/bin/env python3
"""
Standalone HTTP + RFC 6455 WebSocket cross-network multiplayer server for the
Pink Cutecore Hangout Website (Public Servers, Customizable Houses, Pets, Voice Chat).
Pure Python 3 standard library — ready for local, LAN, Docker, or Cloud HTTPS hosting.
"""

import base64
import gzip
import hashlib
import http.server
import json
import os
import random
import secrets
import socket
import socketserver
import sqlite3
import struct
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
import webbrowser

PORT = int(os.environ.get('PORT', '8123'))
HOST = os.environ.get('HOST', '0.0.0.0')
ROOT = os.path.dirname(os.path.abspath(__file__))

def _resolve_db_path() -> str:
    explicit = os.environ.get('COZYVERSE_DB', '').strip()
    if explicit:
        return explicit
    if os.path.isdir('/var/data') and os.access('/var/data', os.W_OK):
        return '/var/data/cozyverse.db'
    return os.path.join(ROOT, 'data', 'cozyverse.db')

DB_PATH = _resolve_db_path()
WS_MAGIC = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'

_cloud_sync_lock = threading.Lock()
_cloud_push_timer = None
_cloud_last_sync_at = 0.0
_cloud_last_error = None


def _get_cloud_provider():
    if os.environ.get('UPSTASH_REDIS_REST_URL') and os.environ.get('UPSTASH_REDIS_REST_TOKEN'):
        return 'upstash_redis'
    if os.environ.get('COZYVERSE_GIST_ID') and os.environ.get('GITHUB_TOKEN'):
        return 'github_gist'
    if os.environ.get('COZYVERSE_CLOUD_SYNC_URL'):
        return 'custom_webhook'
    return None


def _serialize_full_db_snapshot(conn) -> dict:
    tables = [
        'accounts', 'account_sessions', 'custom_places', 'friendships',
        'direct_messages', 'marketplace_items', 'grand_prix_scores',
        'clubs', 'club_members', 'contest_entries', 'contest_votes',
        'player_shops', 'cozygram_posts', 'cozygram_likes',
        'auctions', 'prefab_packs', 'place_versions', 'place_analytics',
    ]
    out = {}
    for tbl in tables:
        try:
            rows = conn.execute(f'SELECT * FROM {tbl}').fetchall()
            out[tbl] = [dict(r) for r in rows]
        except Exception:
            out[tbl] = []
    return {'version': 1, 'exportedAt': time.time(), 'tables': out}


def _restore_full_db_snapshot(conn, snap: dict):
    tables = (snap or {}).get('tables') if isinstance(snap, dict) else None
    if not isinstance(tables, dict):
        return False
    for tbl, rows in tables.items():
        if not isinstance(rows, list) or not rows:
            continue
        if not tbl.replace('_', '').isalnum():
            continue
        cols = [k for k in rows[0].keys() if k.replace('_', '').isalnum()]
        if not cols:
            continue
        placeholders = ','.join(['?'] * len(cols))
        col_list = ','.join(cols)
        sql = f'INSERT OR IGNORE INTO {tbl} ({col_list}) VALUES ({placeholders})'
        for r in rows:
            try:
                conn.execute(sql, tuple(r.get(c) for c in cols))
            except Exception:
                pass
    conn.commit()
    return True


def _cloud_push_now():
    global _cloud_last_sync_at, _cloud_last_error
    provider = _get_cloud_provider()
    if not provider:
        return
    with db_lock:
        conn = _get_db()
        try:
            snap = _serialize_full_db_snapshot(conn)
        finally:
            conn.close()
    raw_b64 = base64.b64encode(gzip.compress(json.dumps(snap).encode('utf-8'))).decode('ascii')
    try:
        if provider == 'upstash_redis':
            base = os.environ['UPSTASH_REDIS_REST_URL'].rstrip('/')
            tok = os.environ['UPSTASH_REDIS_REST_TOKEN'].strip()
            req = urllib.request.Request(
                f'{base}/set/cozyverse_db_snapshot_v1',
                data=raw_b64.encode('utf-8'),
                method='POST',
                headers={'Authorization': f'Bearer {tok}', 'Content-Type': 'text/plain'},
            )
            urllib.request.urlopen(req, timeout=10).read()
        elif provider == 'github_gist':
            gid = os.environ['COZYVERSE_GIST_ID'].strip()
            tok = os.environ['GITHUB_TOKEN'].strip()
            body = json.dumps({'files': {'cozyverse_db_snapshot.b64': {'content': raw_b64}}}).encode('utf-8')
            req = urllib.request.Request(
                f'https://api.github.com/gists/{gid}',
                data=body,
                method='PATCH',
                headers={
                    'Authorization': f'Bearer {tok}',
                    'Accept': 'application/vnd.github+json',
                    'User-Agent': 'CozyVerse-Server',
                },
            )
            urllib.request.urlopen(req, timeout=12).read()
        elif provider == 'custom_webhook':
            url = os.environ['COZYVERSE_CLOUD_SYNC_URL'].strip()
            sec = os.environ.get('COZYVERSE_CLOUD_SYNC_SECRET', '').strip()
            headers = {'Content-Type': 'application/json'}
            if sec:
                headers['Authorization'] = f'Bearer {sec}'
            req = urllib.request.Request(url, data=json.dumps({'snapshotB64': raw_b64}).encode('utf-8'), method='POST', headers=headers)
            urllib.request.urlopen(req, timeout=10).read()
        _cloud_last_sync_at = time.time()
        _cloud_last_error = None
    except Exception as e:
        _cloud_last_error = str(e)


def _schedule_cloud_push():
    global _cloud_push_timer
    if not _get_cloud_provider():
        return
    with _cloud_sync_lock:
        if _cloud_push_timer:
            _cloud_push_timer.cancel()
        _cloud_push_timer = threading.Timer(1.2, _cloud_push_now)
        _cloud_push_timer.daemon = True
        _cloud_push_timer.start()


def _cloud_pull_snapshot():
    global _cloud_last_sync_at, _cloud_last_error
    provider = _get_cloud_provider()
    if not provider:
        return None
    try:
        raw_b64 = None
        if provider == 'upstash_redis':
            base = os.environ['UPSTASH_REDIS_REST_URL'].rstrip('/')
            tok = os.environ['UPSTASH_REDIS_REST_TOKEN'].strip()
            req = urllib.request.Request(
                f'{base}/get/cozyverse_db_snapshot_v1',
                headers={'Authorization': f'Bearer {tok}'},
            )
            res = json.loads(urllib.request.urlopen(req, timeout=5).read().decode('utf-8'))
            raw_b64 = res.get('result')
        elif provider == 'github_gist':
            gid = os.environ['COZYVERSE_GIST_ID'].strip()
            tok = os.environ['GITHUB_TOKEN'].strip()
            req = urllib.request.Request(
                f'https://api.github.com/gists/{gid}',
                headers={
                    'Authorization': f'Bearer {tok}',
                    'Accept': 'application/vnd.github+json',
                    'User-Agent': 'CozyVerse-Server',
                },
            )
            res = json.loads(urllib.request.urlopen(req, timeout=6).read().decode('utf-8'))
            fobj = (res.get('files') or {}).get('cozyverse_db_snapshot.b64')
            if isinstance(fobj, dict):
                if fobj.get('truncated') and fobj.get('raw_url'):
                    raw_b64 = urllib.request.urlopen(urllib.request.Request(fobj['raw_url'], headers={'Authorization': f'Bearer {tok}'}), timeout=6).read().decode('utf-8')
                else:
                    raw_b64 = fobj.get('content')
        elif provider == 'custom_webhook':
            url = os.environ['COZYVERSE_CLOUD_SYNC_URL'].strip()
            sec = os.environ.get('COZYVERSE_CLOUD_SYNC_SECRET', '').strip()
            headers = {'Authorization': f'Bearer {sec}'} if sec else {}
            res = json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=5).read().decode('utf-8'))
            raw_b64 = res.get('snapshotB64')
        if raw_b64 and isinstance(raw_b64, str):
            _cloud_last_sync_at = time.time()
            _cloud_last_error = None
            return json.loads(gzip.decompress(base64.b64decode(raw_b64)).decode('utf-8'))
    except Exception as e:
        _cloud_last_error = str(e)
    return None

MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.obj': 'text/plain; charset=utf-8',
    '.mtl': 'text/plain; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.webmanifest': 'application/manifest+json; charset=utf-8',
}

clients_lock = threading.Lock()
clients = {}  # client_id -> { 'conn', 'send_lock', 'house_code', 'player' }

houses_lock = threading.Lock()
houses = {}  # code -> house_dict

hosted_places_lock = threading.Lock()
live_hosted_places = {}  # pid -> place_dict (supports both guests and accounts for instant multiplayer!)

servers_lock = threading.Lock()
public_servers = {
    'lobby': {'id': 'lobby', 'name': 'CozyVerse Grand Lobby', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 40, 'isOfficial': True},
    'neighborhood': {'id': 'neighborhood', 'name': 'Maplecrest Neighborhood (30 Houses & Jobs)', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 36, 'isOfficial': True},
    'sakura_pond': {'id': 'sakura_pond', 'name': 'Sakura River & Pond', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True},
    'city_market': {'id': 'city_market', 'name': 'Sunset City (10 Buildings)', 'aesthetic': 'minimalist', 'mood': 'minimalist', 'maxPlayers': 30, 'isOfficial': True},
    'apartments': {'id': 'apartments', 'name': 'Skyline Apartments', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True},
    'cairo_oasis': {'id': 'cairo_oasis', 'name': 'Cairo Oasis & Pyramids', 'aesthetic': 'cairo', 'mood': 'cairo', 'maxPlayers': 30, 'isOfficial': True},
    'tropical_beach': {'id': 'tropical_beach', 'name': 'Tropical Sunset Beach', 'aesthetic': 'tropical', 'mood': 'tropical', 'maxPlayers': 30, 'isOfficial': True},
    'kyoto_garden': {'id': 'kyoto_garden', 'name': 'Kyoto Zen River', 'aesthetic': 'kyoto', 'mood': 'kyoto', 'maxPlayers': 30, 'isOfficial': True},
    'cyberpunk_city': {'id': 'cyberpunk_city', 'name': 'Cyberpunk Neon Plaza', 'aesthetic': 'cyberpunk', 'mood': 'cyberpunk', 'maxPlayers': 30, 'isOfficial': True},
    'minimalist_plaza': {'id': 'minimalist_plaza', 'name': 'Minimalist Sculpture Park', 'aesthetic': 'minimalist', 'mood': 'minimalist', 'maxPlayers': 30, 'isOfficial': True},
    'nordic_pine': {'id': 'nordic_pine', 'name': 'Nordic Alpine Lake', 'aesthetic': 'cabin', 'mood': 'cabin', 'maxPlayers': 30, 'isOfficial': True},
    'gothic_manor': {'id': 'gothic_manor', 'name': 'Moonlit Gothic Grounds', 'aesthetic': 'gothic', 'mood': 'gothic', 'maxPlayers': 30, 'isOfficial': True},
    'space_outpost': {'id': 'space_outpost', 'name': 'Lunar Space Outpost', 'aesthetic': 'space', 'mood': 'space', 'maxPlayers': 30, 'isOfficial': True},
    'vaporwave_pier': {'id': 'vaporwave_pier', 'name': '80s Vaporwave Boardwalk', 'aesthetic': 'vaporwave', 'mood': 'vaporwave', 'maxPlayers': 30, 'isOfficial': True},
    'academia_quad': {'id': 'academia_quad', 'name': 'Autumn University Quad', 'aesthetic': 'academia', 'mood': 'academia', 'maxPlayers': 30, 'isOfficial': True},
    'carnival_fair': {'id': 'carnival_fair', 'name': 'Sunset Carnival Fair', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True},
    'starlight_camp': {'id': 'starlight_camp', 'name': 'Starlight Campfire Woods', 'aesthetic': 'cabin', 'mood': 'night', 'maxPlayers': 30, 'isOfficial': True},
    'paris_cafe': {'id': 'paris_cafe', 'name': 'Paris Cafe Boulevard', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True},
    'cherry_park': {'id': 'cherry_park', 'name': 'Cherry Blossom Picnic', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True},
    'hot_springs': {'id': 'hot_springs', 'name': 'Misty Mountain Springs', 'aesthetic': 'kyoto', 'mood': 'kyoto', 'maxPlayers': 30, 'isOfficial': True},
    'skate_park': {'id': 'skate_park', 'name': 'Sunset Skatepark', 'aesthetic': 'minimalist', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True},
    'sunflower_farm': {'id': 'sunflower_farm', 'name': 'Sunflower Meadow Farm', 'aesthetic': 'tropical', 'mood': 'minimalist', 'maxPlayers': 30, 'isOfficial': True},
    'winter_rink': {'id': 'winter_rink', 'name': 'Winter Ice Rink Plaza', 'aesthetic': 'cabin', 'mood': 'cabin', 'maxPlayers': 30, 'isOfficial': True},
    'sunset_speedway': {'id': 'sunset_speedway', 'name': 'Sunset Grand Speedway', 'aesthetic': 'minimalist', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True},
    'cozy_island': {'id': 'cozy_island', 'name': 'Cozy Islands (Farming & Homestead)', 'aesthetic': 'tropical', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True},
    'concert_arena': {'id': 'concert_arena', 'name': 'Live Concert & Event Arena', 'aesthetic': 'cyberpunk', 'mood': 'cyberpunk', 'maxPlayers': 40, 'isOfficial': True},
    'shared_street': {'id': 'shared_street', 'name': 'Shared Neighborhood Street (15 Lots)', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True},
    'clubhouse': {'id': 'clubhouse', 'name': 'Club Guild Hall & Clubhouse', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True},
    'creator_mall': {'id': 'creator_mall', 'name': 'CozyVerse Creator Mall (UGC)', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 40, 'isOfficial': True},
    'theme_park': {'id': 'theme_park', 'name': 'CozyVerse Theme Park & Coasters', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 36, 'isOfficial': True},
    'deep_reef': {'id': 'deep_reef', 'name': 'Deep-Sea Reef & Ruins', 'aesthetic': 'tropical', 'mood': 'tropical', 'maxPlayers': 30, 'isOfficial': True},
    'obby_tower': {'id': 'obby_tower', 'name': 'High-Stakes Endless Obby Tower', 'aesthetic': 'cyberpunk', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True},
    'mystery_manor': {'id': 'mystery_manor', 'name': 'Mystery Mansion (Deduction)', 'aesthetic': 'gothic', 'mood': 'gothic', 'maxPlayers': 30, 'isOfficial': True},
    'trading_plaza': {'id': 'trading_plaza', 'name': 'Live Trading Plaza & Auctions', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 36, 'isOfficial': True},
    'academy_campus': {'id': 'academy_campus', 'name': 'CozyVerse Academy & School', 'aesthetic': 'academia', 'mood': 'academia', 'maxPlayers': 30, 'isOfficial': True},
    'obby_sky': {'id': 'obby_sky', 'name': 'Sky Obby Clouds', 'aesthetic': 'cutecore', 'mood': 'cotton_candy', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_candy': {'id': 'obby_candy', 'name': 'Candy Cloud Escape', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_lava': {'id': 'obby_lava', 'name': 'Volcano Floor Is Lava', 'aesthetic': 'cyberpunk', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_neon': {'id': 'obby_neon', 'name': 'Cyber Neon Grid Obby', 'aesthetic': 'cyberpunk', 'mood': 'cyberpunk', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_rainbow': {'id': 'obby_rainbow', 'name': 'Rainbow Sky Bridge', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_ice': {'id': 'obby_ice', 'name': 'Glacier Crystal Obby', 'aesthetic': 'cabin', 'mood': 'cabin', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_space': {'id': 'obby_space', 'name': 'Asteroid Zero-G Jump', 'aesthetic': 'space', 'mood': 'space', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_sakura': {'id': 'obby_sakura', 'name': 'Floating Sakura Pagoda', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_sunset': {'id': 'obby_sunset', 'name': 'Golden Canyon Rush', 'aesthetic': 'cairo', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_emerald': {'id': 'obby_emerald', 'name': 'Emerald Temple Trials', 'aesthetic': 'kyoto', 'mood': 'kyoto', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_synthwave': {'id': 'obby_synthwave', 'name': '80s Synthwave Run', 'aesthetic': 'vaporwave', 'mood': 'vaporwave', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_gothic': {'id': 'obby_gothic', 'name': 'Phantom Manor Tower', 'aesthetic': 'gothic', 'mood': 'gothic', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_pirate': {'id': 'obby_pirate', 'name': 'Sky Pirate Planks', 'aesthetic': 'tropical', 'mood': 'tropical', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_boba': {'id': 'obby_boba', 'name': 'Bubble Tea Tower Climb', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_strawberry': {'id': 'obby_strawberry', 'name': 'Strawberry Shortcake Run', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_laser': {'id': 'obby_laser', 'name': 'Laser Vault Heist', 'aesthetic': 'cyberpunk', 'mood': 'cyberpunk', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_cloud9': {'id': 'obby_cloud9', 'name': 'Cloud Nine Trampolines', 'aesthetic': 'cutecore', 'mood': 'cotton_candy', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_aquatic': {'id': 'obby_aquatic', 'name': 'Deep Reef Bubble Climb', 'aesthetic': 'tropical', 'mood': 'tropical', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_autumn': {'id': 'obby_autumn', 'name': 'Maple Canopy Sprint', 'aesthetic': 'academia', 'mood': 'academia', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_cottoncandy': {'id': 'obby_cottoncandy', 'name': 'Fairground Coaster Obby', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
    'obby_starlight': {'id': 'obby_starlight', 'name': 'Starlight Observatory', 'aesthetic': 'space', 'mood': 'night', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
}


def get_servers_snapshot():
    with clients_lock:
        counts = {}
        for c in clients.values():
            rid = c['player']['roomId']
            counts[rid] = counts.get(rid, 0) + 1
    with servers_lock:
        result = []
        for sid, srv in public_servers.items():
            result.append({
                'id': sid,
                'name': srv['name'],
                'aesthetic': srv.get('aesthetic', 'cutecore'),
                'mood': srv.get('mood', 'sunset'),
                'maxPlayers': srv.get('maxPlayers', 24),
                'players': counts.get(sid, 0),
                'isOfficial': bool(srv.get('isOfficial')),
                'isObby': bool(srv.get('isObby')),
                'isCustomPlace': bool(srv.get('isCustomPlace')),
                'customPlaceId': srv.get('customPlaceId'),
            })
        return result


db_lock = threading.Lock()


def _get_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False, timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA busy_timeout=5000;')
    return conn


def init_db():
    with db_lock:
        conn = _get_db()
        try:
            try:
                conn.execute('PRAGMA wal_checkpoint(TRUNCATE);')
            except Exception:
                pass
            conn.execute('PRAGMA journal_mode=DELETE;')
            conn.execute('PRAGMA synchronous=FULL;')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS accounts (
                    username TEXT PRIMARY KEY,
                    display_name TEXT NOT NULL,
                    pw_salt TEXT NOT NULL,
                    pw_hash TEXT NOT NULL,
                    token TEXT NOT NULL,
                    avatar_json TEXT,
                    pet_json TEXT,
                    house_json TEXT,
                    bag_json TEXT,
                    updated_at REAL NOT NULL
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS account_sessions (
                    token TEXT PRIMARY KEY,
                    username TEXT NOT NULL,
                    created_at REAL NOT NULL
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS custom_places (
                    id TEXT PRIMARY KEY,
                    owner_username TEXT NOT NULL,
                    name TEXT NOT NULL,
                    data_json TEXT NOT NULL,
                    is_public INTEGER NOT NULL DEFAULT 0,
                    updated_at REAL NOT NULL
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS friendships (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_a TEXT NOT NULL,
                    user_b TEXT NOT NULL,
                    status TEXT NOT NULL,
                    requester TEXT NOT NULL,
                    created_at REAL NOT NULL,
                    UNIQUE(user_a, user_b)
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS direct_messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    sender_username TEXT NOT NULL,
                    recipient_username TEXT NOT NULL,
                    sender_display TEXT NOT NULL,
                    text TEXT NOT NULL,
                    created_at REAL NOT NULL
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS marketplace_items (
                    id TEXT PRIMARY KEY,
                    seller_username TEXT NOT NULL,
                    seller_display TEXT NOT NULL,
                    title TEXT NOT NULL,
                    kind TEXT NOT NULL,
                    price INTEGER NOT NULL DEFAULT 10,
                    payload_json TEXT NOT NULL,
                    sales_count INTEGER NOT NULL DEFAULT 0,
                    created_at REAL NOT NULL
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS grand_prix_scores (
                    username TEXT PRIMARY KEY,
                    display_name TEXT NOT NULL,
                    best_lap_sec REAL NOT NULL,
                    wins INTEGER NOT NULL DEFAULT 0,
                    trophies INTEGER NOT NULL DEFAULT 0,
                    car_name TEXT NOT NULL DEFAULT 'Turbo GT',
                    updated_at REAL NOT NULL
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS clubs (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    emblem TEXT NOT NULL DEFAULT '🌸',
                    motto TEXT NOT NULL DEFAULT '',
                    owner_username TEXT NOT NULL,
                    bank_stars INTEGER NOT NULL DEFAULT 0,
                    house_json TEXT NOT NULL,
                    created_at REAL NOT NULL
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS club_members (
                    club_id TEXT NOT NULL,
                    username TEXT NOT NULL,
                    role TEXT NOT NULL DEFAULT 'member',
                    joined_at REAL NOT NULL,
                    PRIMARY KEY (club_id, username)
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS contest_entries (
                    id TEXT PRIMARY KEY,
                    theme_id TEXT NOT NULL,
                    username TEXT NOT NULL,
                    display_name TEXT NOT NULL,
                    kind TEXT NOT NULL,
                    title TEXT NOT NULL,
                    preview_data TEXT NOT NULL DEFAULT '',
                    votes INTEGER NOT NULL DEFAULT 0,
                    created_at REAL NOT NULL
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS contest_votes (
                    theme_id TEXT NOT NULL,
                    voter_key TEXT NOT NULL,
                    entry_id TEXT NOT NULL,
                    PRIMARY KEY (theme_id, voter_key)
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS player_shops (
                    booth_id TEXT PRIMARY KEY,
                    owner_username TEXT NOT NULL DEFAULT '',
                    owner_display TEXT NOT NULL DEFAULT '',
                    shop_name TEXT NOT NULL DEFAULT 'Available Storefront',
                    items_json TEXT NOT NULL DEFAULT '[]',
                    updated_at REAL NOT NULL
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS cozygram_posts (
                    id TEXT PRIMARY KEY,
                    author_username TEXT NOT NULL,
                    author_display TEXT NOT NULL,
                    world_name TEXT NOT NULL,
                    caption TEXT NOT NULL,
                    tags TEXT NOT NULL DEFAULT '',
                    image_data TEXT NOT NULL,
                    hearts INTEGER NOT NULL DEFAULT 0,
                    created_at REAL NOT NULL
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS cozygram_likes (
                    post_id TEXT NOT NULL,
                    user_key TEXT NOT NULL,
                    PRIMARY KEY (post_id, user_key)
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS auctions (
                    id TEXT PRIMARY KEY,
                    seller_username TEXT NOT NULL,
                    seller_display TEXT NOT NULL,
                    item_title TEXT NOT NULL,
                    kind TEXT NOT NULL,
                    payload_json TEXT NOT NULL,
                    current_bid INTEGER NOT NULL DEFAULT 5,
                    highest_bidder TEXT NOT NULL DEFAULT '',
                    highest_bidder_display TEXT NOT NULL DEFAULT '',
                    ends_at REAL NOT NULL,
                    created_at REAL NOT NULL
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS prefab_packs (
                    id TEXT PRIMARY KEY,
                    author_username TEXT NOT NULL,
                    author_display TEXT NOT NULL,
                    title TEXT NOT NULL,
                    objects_json TEXT NOT NULL,
                    created_at REAL NOT NULL
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS place_versions (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    place_id TEXT NOT NULL,
                    owner_username TEXT NOT NULL,
                    data_json TEXT NOT NULL,
                    created_at REAL NOT NULL
                )
            ''')
            conn.execute('''
                CREATE TABLE IF NOT EXISTS place_analytics (
                    place_id TEXT PRIMARY KEY,
                    plays INTEGER NOT NULL DEFAULT 0,
                    likes INTEGER NOT NULL DEFAULT 0,
                    stars_earned INTEGER NOT NULL DEFAULT 0
                )
            ''')
            for bi in range(1, 7):
                conn.execute(
                    '''INSERT OR IGNORE INTO player_shops (booth_id, owner_username, owner_display, shop_name, items_json, updated_at)
                       VALUES (?, '', '', ?, '[]', ?)''',
                    (f'booth_{bi}', f'Lobby Storefront #{bi} (Unclaimed)', time.time()),
                )
            # Backfill legacy single-token sessions into account_sessions
            conn.execute('''
                INSERT OR IGNORE INTO account_sessions (token, username, created_at)
                SELECT token, username, updated_at FROM accounts WHERE token IS NOT NULL AND token != ''
            ''')
            conn.commit()
            acc_cnt = conn.execute('SELECT COUNT(*) FROM accounts').fetchone()[0]
            if acc_cnt == 0 and _get_cloud_provider():
                snap = _cloud_pull_snapshot()
                if snap:
                    _restore_full_db_snapshot(conn, snap)
            rows = conn.execute('SELECT id, owner_username, name, data_json FROM custom_places WHERE is_public = 1').fetchall()
            with servers_lock:
                for r in rows:
                    try:
                        pdata = json.loads(r['data_json'])
                    except Exception:
                        pdata = {}
                    sid = f"custom:{r['id']}"
                    public_servers[sid] = {
                        'id': sid,
                        'name': f"🌟 {r['name']} (by {r['owner_username']})",
                        'aesthetic': 'cutecore',
                        'mood': pdata.get('skyPreset', 'sunset'),
                        'maxPlayers': 24,
                        'isOfficial': False,
                        'isCustomPlace': True,
                        'customPlaceId': r['id'],
                    }
        finally:
            conn.close()


def _hash_password(password: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt.encode('utf-8'), 120000).hex()


def _normalize_username(raw: str) -> str:
    return ''.join(ch for ch in str(raw or '').strip() if ch.isalnum() or ch in '_-.')[:20]


def _get_account_by_token(token: str):
    if not token:
        return None
    with db_lock:
        conn = _get_db()
        try:
            row = conn.execute(
                '''SELECT a.* FROM account_sessions s
                   JOIN accounts a ON a.username = s.username
                   WHERE s.token = ?''',
                (token,),
            ).fetchone()
            if row:
                return row
            return conn.execute('SELECT * FROM accounts WHERE token = ?', (token,)).fetchone()
        finally:
            conn.close()


def _serialize_account(row) -> dict:
    def _load(col):
        v = row[col]
        if not v:
            return None
        try:
            return json.loads(v)
        except Exception:
            return None

    return {
        'username': row['username'],
        'displayName': row['display_name'],
        'avatar': _load('avatar_json'),
        'pet': _load('pet_json'),
        'house': _load('house_json'),
        'bag': _load('bag_json'),
    }


def _persist_account_house(username: str, house_dict: dict):
    if not username or not isinstance(house_dict, dict):
        return
    with db_lock:
        conn = _get_db()
        try:
            conn.execute(
                'UPDATE accounts SET house_json = ?, updated_at = ? WHERE username = ?',
                (json.dumps(house_dict), time.time(), username),
            )
            conn.commit()
        finally:
            conn.close()


init_db()


def generate_house_code():
    chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    for _ in range(50):
        code = ''.join(random.choice(chars) for _ in range(6))
        if code not in houses:
            return code
    return uuid.uuid4().hex[:6].upper()


def create_default_house(owner_id: str, owner_name: str) -> dict:
    code = generate_house_code()
    return {
        'code': code,
        'ownerId': owner_id,
        'ownerName': owner_name,
        'isPrivate': False,
        'theme': {
            'aesthetic': 'cutecore',
            'layout': 'two_story',
            'wallColor': '#f9c2d6',
            'floorStyle': 'pink_tiles',
            'trimColor': '#ffffff',
            'lighting': 'sunset',
        },
        'furniture': [
            # 1F Center Living Hall (18 pieces)
            {'uid': 'f1', 'type': 'rug_blush', 'x': 1.5, 'z': -4.6, 'y': 0, 'rotY': 0.0},
            {'uid': 'f2', 'type': 'sofa_blush', 'x': 1.5, 'z': -2.8, 'y': 0, 'rotY': 3.14},
            {'uid': 'f3', 'type': 'coffeetable_blush', 'x': 1.5, 'z': -4.8, 'y': 0, 'rotY': 0.0},
            {'uid': 'f4', 'type': 'tvstand_blush', 'x': 1.5, 'z': -7.0, 'y': 0, 'rotY': 0.0},
            {'uid': 'f5', 'type': 'armchair_blush', 'x': 3.9, 'z': -4.7, 'y': 0, 'rotY': -1.57},
            {'uid': 'f6', 'type': 'armchair_blush', 'x': -0.9, 'z': -4.7, 'y': 0, 'rotY': 1.57},
            {'uid': 'f7', 'type': 'sidetable_blush', 'x': 3.4, 'z': -2.8, 'y': 0, 'rotY': 0.0},
            {'uid': 'f8', 'type': 'fireplace_blush', 'x': -2.0, 'z': -8.9, 'y': 0, 'rotY': 0.0},
            {'uid': 'f9', 'type': 'floorlamp_blush', 'x': -4.1, 'z': -8.8, 'y': 0, 'rotY': 0.0},
            {'uid': 'f10', 'type': 'neonsign_blush', 'x': 1.8, 'z': -9.7, 'y': 0, 'rotY': 0.0},
            {'uid': 'f11', 'type': 'indoor_tree_blush', 'x': 4.1, 'z': -8.9, 'y': 0, 'rotY': 0.0},
            {'uid': 'f12', 'type': 'plushie_blush', 'x': 3.5, 'z': -7.1, 'y': 0, 'rotY': -0.4},
            {'uid': 'f13', 'type': 'beanbag_blush', 'x': 3.6, 'z': 5.2, 'y': 0, 'rotY': -2.4},
            {'uid': 'f14', 'type': 'eggchair_blush', 'x': 3.6, 'z': 7.9, 'y': 0, 'rotY': -2.8},
            {'uid': 'f15', 'type': 'sidetable_blush', 'x': 1.8, 'z': 8.8, 'y': 0, 'rotY': 3.14},
            {'uid': 'f16', 'type': 'console_blush', 'x': -0.5, 'z': 9.0, 'y': 0, 'rotY': 3.14},
            {'uid': 'f17', 'type': 'plant_blush', 'x': -4.2, 'z': 8.8, 'y': 0, 'rotY': 0.0},
            {'uid': 'f18', 'type': 'chandelier_blush', 'x': 2.2, 'z': 2.8, 'y': 0, 'rotY': 0.0},
            # 1F West Kitchen & Cafe Wing (17 pieces)
            {'uid': 'f19', 'type': 'kitchenette_blush', 'x': -9.6, 'z': -8.9, 'y': 0, 'rotY': 0.0},
            {'uid': 'f20', 'type': 'fridge_blush', 'x': -6.6, 'z': -8.9, 'y': 0, 'rotY': 0.0},
            {'uid': 'f21', 'type': 'plant_blush', 'x': -11.2, 'z': -8.9, 'y': 0, 'rotY': 0.0},
            {'uid': 'f22', 'type': 'bobacounter_blush', 'x': -10.5, 'z': -3.9, 'y': 0, 'rotY': 1.57},
            {'uid': 'f23', 'type': 'barstool_blush', 'x': -9.1, 'z': -4.7, 'y': 0, 'rotY': -1.57},
            {'uid': 'f24', 'type': 'barstool_blush', 'x': -9.1, 'z': -3.1, 'y': 0, 'rotY': -1.57},
            {'uid': 'f25', 'type': 'rug_blush', 'x': -8.6, 'z': 4.5, 'y': 0, 'rotY': 0.0},
            {'uid': 'f26', 'type': 'diningtable_blush', 'x': -8.6, 'z': 4.5, 'y': 0, 'rotY': 0.0},
            {'uid': 'f27', 'type': 'diningchair_blush', 'x': -10.1, 'z': 4.5, 'y': 0, 'rotY': 1.57},
            {'uid': 'f28', 'type': 'diningchair_blush', 'x': -7.1, 'z': 4.5, 'y': 0, 'rotY': -1.57},
            {'uid': 'f29', 'type': 'diningchair_blush', 'x': -8.6, 'z': 3.1, 'y': 0, 'rotY': 0.0},
            {'uid': 'f30', 'type': 'diningchair_blush', 'x': -8.6, 'z': 5.9, 'y': 0, 'rotY': 3.14},
            {'uid': 'f31', 'type': 'indoor_tree_blush', 'x': -11.0, 'z': 8.8, 'y': 0, 'rotY': 0.0},
            {'uid': 'f32', 'type': 'aquarium_blush', 'x': -6.8, 'z': 8.9, 'y': 0, 'rotY': 3.14},
            {'uid': 'f33', 'type': 'floorlamp_blush', 'x': -11.2, 'z': 0.4, 'y': 0, 'rotY': 0.0},
            {'uid': 'f34', 'type': 'sidetable_blush', 'x': -11.0, 'z': 2.0, 'y': 0, 'rotY': 1.57},
            {'uid': 'f35', 'type': 'plushie_blush', 'x': -6.4, 'z': 2.6, 'y': 0, 'rotY': -0.7},
            # 1F East Study, Music & Arcade Wing (15 pieces -> 50 total on 1F)
            {'uid': 'f36', 'type': 'bookshelf_blush', 'x': 7.4, 'z': -9.0, 'y': 0, 'rotY': 0.0},
            {'uid': 'f37', 'type': 'bookshelf_blush', 'x': 10.2, 'z': -9.0, 'y': 0, 'rotY': 0.0},
            {'uid': 'f38', 'type': 'floorlamp_blush', 'x': 6.1, 'z': -8.9, 'y': 0, 'rotY': 0.0},
            {'uid': 'f39', 'type': 'gamingdesk_blush', 'x': 8.6, 'z': -6.2, 'y': 0, 'rotY': -1.57},
            {'uid': 'f40', 'type': 'armchair_blush', 'x': 7.2, 'z': -6.2, 'y': 0, 'rotY': 1.57},
            {'uid': 'f41', 'type': 'plushie_blush', 'x': 6.3, 'z': -3.0, 'y': 0, 'rotY': 0.8},
            {'uid': 'f42', 'type': 'rug_blush', 'x': 8.3, 'z': 5.5, 'y': 0, 'rotY': 0.0},
            {'uid': 'f43', 'type': 'loveseat_blush', 'x': 6.7, 'z': 5.6, 'y': 0, 'rotY': 1.57},
            {'uid': 'f44', 'type': 'coffeetable_blush', 'x': 8.4, 'z': 5.6, 'y': 0, 'rotY': 0.0},
            {'uid': 'f45', 'type': 'piano_blush', 'x': 10.6, 'z': 3.4, 'y': 0, 'rotY': -1.57},
            {'uid': 'f46', 'type': 'clawmachine_blush', 'x': 10.7, 'z': 7.5, 'y': 0, 'rotY': -1.57},
            {'uid': 'f47', 'type': 'clawmachine_blush', 'x': 9.0, 'z': 8.7, 'y': 0, 'rotY': 3.14},
            {'uid': 'f48', 'type': 'plant_blush', 'x': 6.2, 'z': 8.8, 'y': 0, 'rotY': 0.0},
            {'uid': 'f49', 'type': 'sidetable_blush', 'x': 6.8, 'z': 3.8, 'y': 0, 'rotY': 0.0},
            {'uid': 'f50', 'type': 'chandelier_blush', 'x': 8.8, 'z': 1.2, 'y': 0, 'rotY': 0.0},
            # 2F Loft & Master Suite (14 pieces -> 64 total)
            {'uid': 'f51', 'type': 'sectional_blush', 'x': -8.2, 'z': -6.8, 'y': 4.2, 'rotY': 0.0},
            {'uid': 'f52', 'type': 'rug_blush', 'x': -7.5, 'z': -4.5, 'y': 4.2, 'rotY': 0.0},
            {'uid': 'f53', 'type': 'coffeetable_blush', 'x': -7.5, 'z': -4.5, 'y': 4.2, 'rotY': 0.0},
            {'uid': 'f54', 'type': 'tvstand_blush', 'x': -7.5, 'z': -1.8, 'y': 4.2, 'rotY': 3.14},
            {'uid': 'f55', 'type': 'beanbag_blush', 'x': -10.5, 'z': -2.2, 'y': 4.2, 'rotY': 0.6},
            {'uid': 'f56', 'type': 'aquarium_blush', 'x': 0.3, 'z': -8.9, 'y': 4.2, 'rotY': 0.0},
            {'uid': 'f57', 'type': 'eggchair_blush', 'x': -2.8, 'z': -7.7, 'y': 4.2, 'rotY': 0.3},
            {'uid': 'f58', 'type': 'indoor_tree_blush', 'x': -10.9, 'z': -8.9, 'y': 4.2, 'rotY': 0.0},
            {'uid': 'f59', 'type': 'neonsign_blush', 'x': -4.5, 'z': -9.6, 'y': 4.2, 'rotY': 0.0},
            {'uid': 'f60', 'type': 'canopybed_blush', 'x': 7.7, 'z': -6.6, 'y': 4.2, 'rotY': 0.0},
            {'uid': 'f61', 'type': 'sidetable_blush', 'x': 5.4, 'z': -7.6, 'y': 4.2, 'rotY': 0.0},
            {'uid': 'f62', 'type': 'vanity_blush', 'x': 10.6, 'z': 3.4, 'y': 4.2, 'rotY': -1.57},
            {'uid': 'f63', 'type': 'dresser_blush', 'x': 10.7, 'z': -2.0, 'y': 4.2, 'rotY': -1.57},
            {'uid': 'f64', 'type': 'bathtub_blush', 'x': 5.8, 'z': 7.5, 'y': 4.2, 'rotY': 1.57},
        ],
    }


def ws_encode_text(text: str) -> bytes:
    payload = text.encode('utf-8')
    length = len(payload)
    header = bytearray([0x81])
    if length < 126:
        header.append(length)
    elif length < 65536:
        header.append(126)
        header.extend(struct.pack('!H', length))
    else:
        header.append(127)
        header.extend(struct.pack('!Q', length))
    return bytes(header) + payload


def ws_encode_pong(payload: bytes) -> bytes:
    length = len(payload)
    header = bytearray([0x8A])
    if length < 126:
        header.append(length)
    else:
        header.append(126)
        header.extend(struct.pack('!H', length))
    return bytes(header) + payload


def recv_exact(conn: socket.socket, n: int) -> bytes:
    buf = bytearray()
    while len(buf) < n:
        chunk = conn.recv(n - len(buf))
        if not chunk:
            raise ConnectionError('Socket closed')
        buf.extend(chunk)
    return bytes(buf)


def ws_read_message(conn: socket.socket):
    fragments = []
    msg_opcode = None
    total_len = 0

    while True:
        b1, b2 = recv_exact(conn, 2)
        fin = (b1 & 0x80) != 0
        opcode = b1 & 0x0F
        masked = (b2 & 0x80) != 0
        length = b2 & 0x7F

        if length == 126:
            (length,) = struct.unpack('!H', recv_exact(conn, 2))
        elif length == 127:
            (length,) = struct.unpack('!Q', recv_exact(conn, 8))

        if length > 16 * 1024 * 1024:
            raise ValueError('Frame too large')

        mask_key = recv_exact(conn, 4) if masked else None
        payload = bytearray(recv_exact(conn, length))
        if masked and mask_key:
            for i in range(length):
                payload[i] ^= mask_key[i % 4]

        # Control frames (Close=0x8, Ping=0x9, Pong=0xA) can interleave any message
        if opcode == 0x8:
            return 0x8, bytes(payload)
        if opcode == 0x9:
            return 0x9, bytes(payload)
        if opcode == 0xA:
            if msg_opcode is None and fin:
                return 0xA, bytes(payload)
            continue

        if opcode != 0x0:
            msg_opcode = opcode
        total_len += len(payload)
        if total_len > 16 * 1024 * 1024:
            raise ValueError('Message too large')
        fragments.append(bytes(payload))

        if fin:
            return (msg_opcode or 0x1), b''.join(fragments)


def send_to_client(client_entry: dict, message_dict: dict):
    frame = ws_encode_text(json.dumps(message_dict))
    with client_entry['send_lock']:
        client_entry['conn'].sendall(frame)


def send_to_id(target_id: str, message_dict: dict):
    with clients_lock:
        entry = clients.get(target_id)
    if entry:
        try:
            send_to_client(entry, message_dict)
        except Exception:
            remove_client(target_id)


def send_to_username(username_lower: str, message_dict: dict):
    if not username_lower:
        return
    uname_key = username_lower.lower()
    with clients_lock:
        targets = [(cid, e) for cid, e in clients.items() if (e.get('username') or '').lower() == uname_key]
    for cid, entry in targets:
        try:
            send_to_client(entry, message_dict)
        except Exception:
            remove_client(cid)


def get_online_user_map():
    out = {}
    with clients_lock:
        for cid, entry in clients.items():
            uname = (entry.get('username') or '').lower()
            if uname:
                rid = entry['player'].get('roomId', 'lobby')
                with servers_lock:
                    srv = public_servers.get(rid)
                    rname = srv['name'] if srv else rid
                out[uname] = {'clientId': cid, 'roomId': rid, 'roomName': rname}
    return out


def broadcast_all(message_dict: dict):
    frame = ws_encode_text(json.dumps(message_dict))
    dead_ids = []
    with clients_lock:
        targets = list(clients.items())
    for cid, entry in targets:
        try:
            with entry['send_lock']:
                entry['conn'].sendall(frame)
        except Exception:
            dead_ids.append(cid)
    for cid in dead_ids:
        remove_client(cid)


def broadcast_room(room_id: str, message_dict: dict, exclude_id: str = None):
    frame = ws_encode_text(json.dumps(message_dict))
    dead_ids = []
    with clients_lock:
        targets = [
            (cid, entry)
            for cid, entry in clients.items()
            if cid != exclude_id and entry['player']['roomId'] == room_id
        ]
    for cid, entry in targets:
        try:
            with entry['send_lock']:
                entry['conn'].sendall(frame)
        except Exception:
            dead_ids.append(cid)

    for cid in dead_ids:
        remove_client(cid)


def remove_client(client_id: str):
    with clients_lock:
        removed = clients.pop(client_id, None)
    if removed:
        room_id = removed['player']['roomId']
        try:
            removed['conn'].close()
        except Exception:
            pass
        broadcast_room(room_id, {'type': 'player_leave', 'id': client_id})
        broadcast_all({'type': 'servers_list', 'servers': get_servers_snapshot()})


class HangoutRequestHandler(http.server.BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    rbufsize = 0

    def log_message(self, format, *args):
        pass

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.end_headers()

    def _send_json(self, status: int, payload: dict):
        body = json.dumps(payload).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-cache')
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self, max_bytes: int = 1000 * 1024 * 1024) -> dict:
        try:
            length = int(self.headers.get('Content-Length', '0'))
        except ValueError:
            length = 0
        if length <= 0 or length > max_bytes:
            return {}
        raw = self.rfile.read(length)
        try:
            return json.loads(raw.decode('utf-8'))
        except Exception:
            return {}

    def do_POST(self):
        clean_path = urllib.parse.unquote(self.path.split('?', 1)[0])
        data = self._read_json_body()

        if clean_path == '/api/auth/register':
            uname = _normalize_username(data.get('username'))
            pw = str(data.get('password') or '')
            if len(uname) < 2:
                self._send_json(400, {'ok': False, 'error': 'Username must be at least 2 letters/numbers.'})
                return
            if len(pw) < 4:
                self._send_json(400, {'ok': False, 'error': 'Password must be at least 4 characters.'})
                return
            uname_key = uname.lower()
            salt = secrets.token_hex(16)
            pw_hash = _hash_password(pw, salt)
            token = secrets.token_urlsafe(32)
            starter_house = data.get('house') if isinstance(data.get('house'), dict) else create_default_house(uname_key, uname)
            starter_house['ownerName'] = uname
            with db_lock:
                conn = _get_db()
                try:
                    exists = conn.execute('SELECT 1 FROM accounts WHERE username = ?', (uname_key,)).fetchone()
                    if exists:
                        self._send_json(409, {'ok': False, 'error': 'Username is already taken. Sign in instead!'})
                        return
                    conn.execute(
                        '''INSERT INTO accounts (username, display_name, pw_salt, pw_hash, token, avatar_json, pet_json, house_json, bag_json, updated_at)
                           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
                        (
                            uname_key,
                            uname,
                            salt,
                            pw_hash,
                            token,
                            json.dumps(data.get('avatar')) if data.get('avatar') is not None else None,
                            json.dumps(data.get('pet')) if data.get('pet') is not None else None,
                            json.dumps(starter_house),
                            json.dumps(data.get('bag')) if data.get('bag') is not None else None,
                            time.time(),
                        ),
                    )
                    conn.execute(
                        'INSERT OR REPLACE INTO account_sessions (token, username, created_at) VALUES (?, ?, ?)',
                        (token, uname_key, time.time()),
                    )
                    conn.commit()
                    row = conn.execute('SELECT * FROM accounts WHERE username = ?', (uname_key,)).fetchone()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'token': token, 'account': _serialize_account(row)})
            _schedule_cloud_push()
            return

        if clean_path == '/api/auth/login':
            uname_key = _normalize_username(data.get('username')).lower()
            pw = str(data.get('password') or '')
            with db_lock:
                conn = _get_db()
                try:
                    row = conn.execute('SELECT * FROM accounts WHERE username = ?', (uname_key,)).fetchone()
                    if not row:
                        self._send_json(404, {'ok': False, 'code': 'ACCOUNT_NOT_FOUND', 'error': 'Account not found on server.'})
                        return
                    if _hash_password(pw, row['pw_salt']) != row['pw_hash']:
                        self._send_json(401, {'ok': False, 'code': 'INVALID_PASSWORD', 'error': 'Invalid username or password.'})
                        return
                    token = secrets.token_urlsafe(32)
                    conn.execute(
                        'INSERT OR REPLACE INTO account_sessions (token, username, created_at) VALUES (?, ?, ?)',
                        (token, uname_key, time.time()),
                    )
                    conn.execute('UPDATE accounts SET token = ?, updated_at = ? WHERE username = ?', (token, time.time(), uname_key))
                    conn.commit()
                    row = conn.execute('SELECT * FROM accounts WHERE username = ?', (uname_key,)).fetchone()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'token': token, 'account': _serialize_account(row)})
            _schedule_cloud_push()
            return

        if clean_path == '/api/auth/session':
            token = str(data.get('token') or '')
            row = _get_account_by_token(token)
            if not row:
                self._send_json(401, {'ok': False, 'error': 'Session expired.'})
                return
            self._send_json(200, {'ok': True, 'token': token, 'account': _serialize_account(row)})
            _schedule_cloud_push()
            return

        if clean_path == '/api/account/save':
            row = _get_account_by_token(str(data.get('token') or ''))
            if not row:
                self._send_json(401, {'ok': False, 'error': 'Please sign in first.'})
                return
            now_ts = time.time()
            with db_lock:
                conn = _get_db()
                try:
                    if data.get('displayName'):
                        conn.execute('UPDATE accounts SET display_name = ? WHERE username = ?', (str(data['displayName'])[:20], row['username']))
                    if 'avatar' in data and data['avatar'] is not None:
                        conn.execute('UPDATE accounts SET avatar_json = ? WHERE username = ?', (json.dumps(data['avatar']), row['username']))
                    if 'pet' in data:
                        conn.execute('UPDATE accounts SET pet_json = ? WHERE username = ?', (json.dumps(data['pet']), row['username']))
                    if 'house' in data and isinstance(data['house'], dict) and data['house'].get('code'):
                        existing_house = None
                        try:
                            existing_house = json.loads(row['house_json']) if row['house_json'] else None
                        except Exception:
                            existing_house = None
                        incoming = data['house']
                        # Guard against accidental overwrite by an un-synced guest starter house
                        if (
                            not existing_house
                            or existing_house.get('code') == incoming.get('code')
                            or len(incoming.get('furniture') or []) > 0
                        ):
                            conn.execute('UPDATE accounts SET house_json = ? WHERE username = ?', (json.dumps(incoming), row['username']))
                    if 'bag' in data and data['bag'] is not None:
                        conn.execute('UPDATE accounts SET bag_json = ? WHERE username = ?', (json.dumps(data['bag']), row['username']))
                    conn.execute('UPDATE accounts SET updated_at = ? WHERE username = ?', (now_ts, row['username']))
                    conn.commit()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'updatedAt': now_ts})
            _schedule_cloud_push()
            return

        if clean_path == '/api/places/save':
            row = _get_account_by_token(str(data.get('token') or ''))
            if not row:
                self._send_json(401, {'ok': False, 'error': 'Sign in to save places to your account!'})
                return
            place = data.get('place')
            if not isinstance(place, dict):
                self._send_json(400, {'ok': False, 'error': 'Missing place data.'})
                return
            pid = _normalize_username(place.get('id') or '') or f"pl_{uuid.uuid4().hex[:8]}"
            pname = str(place.get('name') or 'My Custom Place').strip()[:40] or 'My Custom Place'
            is_pub = 1 if place.get('isPublic') else 0
            place['id'] = pid
            place['name'] = pname
            place['owner'] = row['display_name']
            place_json = json.dumps(place)
            with db_lock:
                conn = _get_db()
                try:
                    existing = conn.execute('SELECT owner_username FROM custom_places WHERE id = ?', (pid,)).fetchone()
                    if existing and existing['owner_username'] != row['username']:
                        pid = f"pl_{uuid.uuid4().hex[:8]}"
                        place['id'] = pid
                        place_json = json.dumps(place)
                    conn.execute(
                        '''INSERT INTO custom_places (id, owner_username, name, data_json, is_public, updated_at)
                           VALUES (?, ?, ?, ?, ?, ?)
                           ON CONFLICT(id) DO UPDATE SET
                             name = excluded.name,
                             data_json = excluded.data_json,
                             is_public = excluded.is_public,
                             updated_at = excluded.updated_at''',
                        (pid, row['username'], pname, place_json, is_pub, time.time()),
                    )
                    conn.execute(
                        'INSERT INTO place_versions (place_id, owner_username, data_json, created_at) VALUES (?, ?, ?, ?)',
                        (pid, row['username'], place_json, time.time()),
                    )
                    conn.execute(
                        'INSERT OR IGNORE INTO place_analytics (place_id, plays, likes, stars_earned) VALUES (?, 0, 0, 0)',
                        (pid,),
                    )
                    conn.commit()
                finally:
                    conn.close()
            sid = f"custom:{pid}"
            with servers_lock:
                if is_pub:
                    public_servers[sid] = {
                        'id': sid,
                        'name': f"🌟 {pname} (by {row['display_name']})",
                        'aesthetic': 'cutecore',
                        'mood': place.get('skyPreset', 'sunset'),
                        'maxPlayers': 24,
                        'isOfficial': False,
                        'isCustomPlace': True,
                        'customPlaceId': pid,
                    }
                else:
                    public_servers.pop(sid, None)
            broadcast_all({'type': 'servers_list', 'servers': get_servers_snapshot()})
            self._send_json(200, {'ok': True, 'placeId': pid, 'isPublic': bool(is_pub)})
            _schedule_cloud_push()
            return

        if clean_path == '/api/places/delete':
            row = _get_account_by_token(str(data.get('token') or ''))
            pid = _normalize_username(data.get('placeId') or '')
            if not row or not pid:
                self._send_json(400, {'ok': False, 'error': 'Invalid request.'})
                return
            with db_lock:
                conn = _get_db()
                try:
                    conn.execute('DELETE FROM custom_places WHERE id = ? AND owner_username = ?', (pid, row['username']))
                    conn.commit()
                finally:
                    conn.close()
            with servers_lock:
                public_servers.pop(f"custom:{pid}", None)
            broadcast_all({'type': 'servers_list', 'servers': get_servers_snapshot()})
            self._send_json(200, {'ok': True})
            _schedule_cloud_push()
            return

        if clean_path == '/api/account/import':
            tok_in = str(data.get('token') or '')
            row = _get_account_by_token(tok_in)
            payload_src = data.get('backup') if isinstance(data.get('backup'), dict) else data
            imp_acc = payload_src.get('account') if isinstance(payload_src.get('account'), dict) else None
            imp_places = payload_src.get('customPlaces') or data.get('customPlaces') or []
            if not imp_acc:
                self._send_json(400, {'ok': False, 'error': 'Missing exported account data.'})
                return
            uname = _normalize_username(imp_acc.get('username') or (row['username'] if row else ''))
            if len(uname) < 2:
                self._send_json(400, {'ok': False, 'error': 'Valid username required to import.'})
                return
            uname_key = uname.lower()
            now_ts = time.time()
            pw = str(data.get('password') or '')
            with db_lock:
                conn = _get_db()
                try:
                    existing = conn.execute('SELECT * FROM accounts WHERE username = ?', (uname_key,)).fetchone()
                    if existing:
                        signed_as_owner = bool(row and row['username'] == uname_key)
                        pw_ok = bool(pw and _hash_password(pw, existing['pw_salt']) == existing['pw_hash'])
                        if not signed_as_owner and not pw_ok:
                            self._send_json(403, {'ok': False, 'error': 'Sign in as this account or provide its password to restore over it.'})
                            return
                        new_tok = tok_in if signed_as_owner else secrets.token_urlsafe(32)
                        conn.execute(
                            '''UPDATE accounts SET display_name=?, avatar_json=?, pet_json=?, house_json=?, bag_json=?, updated_at=? WHERE username=?''',
                            (
                                str(imp_acc.get('displayName') or existing['display_name'])[:20],
                                json.dumps(imp_acc.get('avatar')) if imp_acc.get('avatar') is not None else existing['avatar_json'],
                                json.dumps(imp_acc.get('pet')) if imp_acc.get('pet') is not None else existing['pet_json'],
                                json.dumps(imp_acc.get('house')) if imp_acc.get('house') is not None else existing['house_json'],
                                json.dumps(imp_acc.get('bag')) if imp_acc.get('bag') is not None else existing['bag_json'],
                                now_ts,
                                uname_key,
                            ),
                        )
                        if not signed_as_owner:
                            conn.execute('INSERT OR REPLACE INTO account_sessions (token, username, created_at) VALUES (?, ?, ?)', (new_tok, uname_key, now_ts))
                    else:
                        if len(pw) < 4:
                            self._send_json(400, {'ok': False, 'error': 'Set a password (4+ chars) when creating from backup.'})
                            return
                        new_tok = secrets.token_urlsafe(32)
                        salt = secrets.token_hex(16)
                        pw_hash = _hash_password(pw, salt)
                        conn.execute(
                            '''INSERT INTO accounts (username, display_name, pw_salt, pw_hash, token, avatar_json, pet_json, house_json, bag_json, updated_at)
                               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)''',
                            (
                                uname_key,
                                str(imp_acc.get('displayName') or uname)[:20],
                                salt,
                                pw_hash,
                                new_tok,
                                json.dumps(imp_acc.get('avatar')) if imp_acc.get('avatar') is not None else None,
                                json.dumps(imp_acc.get('pet')) if imp_acc.get('pet') is not None else None,
                                json.dumps(imp_acc.get('house')) if imp_acc.get('house') is not None else json.dumps(create_default_house(uname_key, uname)),
                                json.dumps(imp_acc.get('bag')) if imp_acc.get('bag') is not None else None,
                                now_ts,
                            ),
                        )
                        conn.execute('INSERT OR REPLACE INTO account_sessions (token, username, created_at) VALUES (?, ?, ?)', (new_tok, uname_key, now_ts))
                    for cp in imp_places:
                        if isinstance(cp, dict) and cp.get('id') and cp.get('data'):
                            conn.execute(
                                '''INSERT INTO custom_places (id, owner_username, name, data_json, is_public, updated_at)
                                   VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, data_json=excluded.data_json, is_public=excluded.is_public, updated_at=excluded.updated_at''',
                                (cp['id'], uname_key, str(cp.get('name') or 'Imported Place')[:40], json.dumps(cp['data']), 1 if cp.get('isPublic') else 0, now_ts),
                            )
                    conn.commit()
                    saved_row = conn.execute('SELECT * FROM accounts WHERE username = ?', (uname_key,)).fetchone()
                finally:
                    conn.close()
            _schedule_cloud_push()
            self._send_json(200, {'ok': True, 'token': new_tok, 'account': _serialize_account(saved_row)})
            return

        if clean_path == '/api/places/host':
            place = data.get('place')
            if not isinstance(place, dict):
                self._send_json(400, {'ok': False, 'error': 'Missing place data.'})
                return
            row = _get_account_by_token(str(data.get('token') or ''))
            host_label = (row['display_name'] if row else str(data.get('hostName') or 'Player').strip()[:20]) or 'Player'
            pid = _normalize_username(place.get('id') or '') or f"rblx_{uuid.uuid4().hex[:8]}"
            pname = str(place.get('name') or 'Roblox World').strip()[:40] or 'Roblox World'
            place['id'] = pid
            place['name'] = pname
            place['owner'] = host_label
            place['isPublic'] = True
            with hosted_places_lock:
                live_hosted_places[pid] = place
            if row:
                try:
                    pjson = json.dumps(place)
                    with db_lock:
                        conn = _get_db()
                        try:
                            conn.execute(
                                '''INSERT INTO custom_places (id, owner_username, name, data_json, is_public, updated_at)
                                   VALUES (?, ?, ?, ?, 1, ?)
                                   ON CONFLICT(id) DO UPDATE SET name = excluded.name, data_json = excluded.data_json, is_public = 1, updated_at = excluded.updated_at''',
                                (pid, row['username'], pname, pjson, time.time()),
                            )
                            conn.commit()
                        finally:
                            conn.close()
                except Exception:
                    pass
            sid = f"custom:{pid}"
            with servers_lock:
                public_servers[sid] = {
                    'id': sid,
                    'name': f"🎮 {pname} (by {host_label})",
                    'aesthetic': 'cutecore',
                    'mood': place.get('skyPreset', 'sakura'),
                    'maxPlayers': 24,
                    'isOfficial': False,
                    'isCustomPlace': True,
                    'customPlaceId': pid,
                }
            broadcast_all({'type': 'servers_list', 'servers': get_servers_snapshot()})
            self._send_json(200, {'ok': True, 'placeId': pid, 'serverId': sid, 'name': pname})
            return

        if clean_path == '/api/friends/request':
            row = _get_account_by_token(str(data.get('token') or ''))
            if not row:
                self._send_json(401, {'ok': False, 'error': 'Please sign in first!'})
                return
            target_key = _normalize_username(data.get('targetUsername') or '').lower()
            me_key = row['username'].lower()
            if not target_key or target_key == me_key:
                self._send_json(400, {'ok': False, 'error': 'Enter another player username!'})
                return
            ua, ub = (me_key, target_key) if me_key < target_key else (target_key, me_key)
            now_ts = time.time()
            with db_lock:
                conn = _get_db()
                try:
                    target_row = conn.execute('SELECT username, display_name FROM accounts WHERE username = ?', (target_key,)).fetchone()
                    if not target_row:
                        self._send_json(404, {'ok': False, 'error': f'Account "{target_key}" not found!'})
                        return
                    existing = conn.execute('SELECT * FROM friendships WHERE user_a = ? AND user_b = ?', (ua, ub)).fetchone()
                    if existing:
                        if existing['status'] == 'accepted':
                            self._send_json(200, {'ok': True, 'status': 'accepted', 'message': 'Already friends!'})
                            return
                        if existing['requester'] != me_key:
                            conn.execute('UPDATE friendships SET status = ? WHERE id = ?', ('accepted', existing['id']))
                            conn.commit()
                            send_to_username(target_key, {'type': 'friend_event', 'kind': 'accepted', 'fromUsername': me_key, 'fromDisplay': row['display_name']})
                            self._send_json(200, {'ok': True, 'status': 'accepted', 'message': f'Accepted {target_row["display_name"]} as a friend!'})
                            return
                        self._send_json(200, {'ok': True, 'status': 'pending', 'message': 'Friend request already sent!'})
                        return
                    conn.execute(
                        'INSERT INTO friendships (user_a, user_b, status, requester, created_at) VALUES (?, ?, ?, ?, ?)',
                        (ua, ub, 'pending', me_key, now_ts),
                    )
                    conn.commit()
                finally:
                    conn.close()
            send_to_username(target_key, {'type': 'friend_event', 'kind': 'request', 'fromUsername': me_key, 'fromDisplay': row['display_name']})
            self._send_json(200, {'ok': True, 'status': 'pending', 'message': f'Sent friend request to {target_key}!'})
            return

        if clean_path == '/api/friends/respond':
            row = _get_account_by_token(str(data.get('token') or ''))
            if not row:
                self._send_json(401, {'ok': False, 'error': 'Please sign in first!'})
                return
            req_key = _normalize_username(data.get('requesterUsername') or '').lower()
            me_key = row['username'].lower()
            accept = bool(data.get('accept'))
            ua, ub = (me_key, req_key) if me_key < req_key else (req_key, me_key)
            with db_lock:
                conn = _get_db()
                try:
                    if accept:
                        conn.execute('UPDATE friendships SET status = ? WHERE user_a = ? AND user_b = ?', ('accepted', ua, ub))
                    else:
                        conn.execute('DELETE FROM friendships WHERE user_a = ? AND user_b = ?', (ua, ub))
                    conn.commit()
                finally:
                    conn.close()
            if accept:
                send_to_username(req_key, {'type': 'friend_event', 'kind': 'accepted', 'fromUsername': me_key, 'fromDisplay': row['display_name']})
            self._send_json(200, {'ok': True, 'accepted': accept})
            return

        if clean_path == '/api/friends/remove':
            row = _get_account_by_token(str(data.get('token') or ''))
            if not row:
                self._send_json(401, {'ok': False, 'error': 'Please sign in first!'})
                return
            target_key = _normalize_username(data.get('targetUsername') or '').lower()
            me_key = row['username'].lower()
            ua, ub = (me_key, target_key) if me_key < target_key else (target_key, me_key)
            with db_lock:
                conn = _get_db()
                try:
                    conn.execute('DELETE FROM friendships WHERE user_a = ? AND user_b = ?', (ua, ub))
                    conn.commit()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True})
            return

        if clean_path == '/api/dms/send':
            row = _get_account_by_token(str(data.get('token') or ''))
            if not row:
                self._send_json(401, {'ok': False, 'error': 'Please sign in first!'})
                return
            target_key = _normalize_username(data.get('targetUsername') or '').lower()
            text = str(data.get('text') or '').strip()[:300]
            if not target_key or not text:
                self._send_json(400, {'ok': False, 'error': 'Missing recipient or message text.'})
                return
            me_key = row['username'].lower()
            now_ts = time.time()
            with db_lock:
                conn = _get_db()
                try:
                    trow = conn.execute('SELECT username FROM accounts WHERE username = ?', (target_key,)).fetchone()
                    if not trow:
                        self._send_json(404, {'ok': False, 'error': 'Recipient not found.'})
                        return
                    conn.execute(
                        'INSERT INTO direct_messages (sender_username, recipient_username, sender_display, text, created_at) VALUES (?, ?, ?, ?, ?)',
                        (me_key, target_key, row['display_name'], text, now_ts),
                    )
                    conn.commit()
                finally:
                    conn.close()
            pkt = {
                'type': 'dm_message',
                'fromUsername': me_key,
                'fromDisplay': row['display_name'],
                'toUsername': target_key,
                'text': text,
                'createdAt': now_ts,
            }
            send_to_username(target_key, pkt)
            send_to_username(me_key, pkt)
            self._send_json(200, {'ok': True, 'message': pkt})
            return

        if clean_path == '/api/marketplace/publish':
            row = _get_account_by_token(str(data.get('token') or ''))
            if not row:
                self._send_json(401, {'ok': False, 'error': 'Sign in to publish to the Creator Marketplace!'})
                return
            title = str(data.get('title') or '').strip()[:42]
            kind = str(data.get('kind') or 'shirt')
            price = max(1, min(1000, int(data.get('price') or 5)))
            payload = data.get('payload')
            if not title or kind not in ('shirt', 'obj_hat', 'prefab') or not isinstance(payload, dict):
                self._send_json(400, {'ok': False, 'error': 'Invalid marketplace item.'})
                return
            mid = f"mkt_{uuid.uuid4().hex[:10]}"
            pjson = json.dumps(payload)
            with db_lock:
                conn = _get_db()
                try:
                    conn.execute(
                        '''INSERT INTO marketplace_items (id, seller_username, seller_display, title, kind, price, payload_json, sales_count, created_at)
                           VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)''',
                        (mid, row['username'], row['display_name'], title, kind, price, pjson, time.time()),
                    )
                    conn.commit()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'id': mid})
            return

        if clean_path == '/api/marketplace/buy':
            buyer = _get_account_by_token(str(data.get('token') or ''))
            mid = str(data.get('id') or '').strip()
            with db_lock:
                conn = _get_db()
                try:
                    item = conn.execute('SELECT * FROM marketplace_items WHERE id = ?', (mid,)).fetchone()
                    if not item:
                        self._send_json(404, {'ok': False, 'error': 'Item not found.'})
                        return
                    conn.execute('UPDATE marketplace_items SET sales_count = sales_count + 1 WHERE id = ?', (mid,))
                    cut = max(1, int(round(item['price'] * 0.7)))
                    seller_row = conn.execute('SELECT bag_json FROM accounts WHERE username = ?', (item['seller_username'],)).fetchone()
                    if seller_row and (not buyer or buyer['username'] != item['seller_username']):
                        bag = {}
                        try:
                            bag = json.loads(seller_row['bag_json']) if seller_row['bag_json'] else {}
                        except Exception:
                            bag = {}
                        bag['stars'] = int(bag.get('stars') or 0) + cut
                        conn.execute('UPDATE accounts SET bag_json = ? WHERE username = ?', (json.dumps(bag), item['seller_username']))
                    conn.commit()
                    payload = json.loads(item['payload_json'])
                finally:
                    conn.close()
            if not buyer or buyer['username'] != item['seller_username']:
                send_to_username(item['seller_username'], {
                    'type': 'stars_earned',
                    'delta': max(1, int(round(item['price'] * 0.7))),
                    'reason': f"Marketplace sale: {item['title']}",
                })
            self._send_json(200, {
                'ok': True,
                'item': {
                    'id': item['id'],
                    'title': item['title'],
                    'kind': item['kind'],
                    'price': item['price'],
                    'sellerDisplay': item['seller_display'],
                    'payload': payload,
                },
            })
            return

        if clean_path == '/api/racing/submit':
            row = _get_account_by_token(str(data.get('token') or ''))
            uname = row['username'] if row else f"guest_{_normalize_username(data.get('displayName') or 'racer').lower() or 'racer'}"
            disp = row['display_name'] if row else str(data.get('displayName') or 'Racer')[:20]
            lap_sec = max(4.0, float(data.get('lapSec') or 999.0))
            won = bool(data.get('won', True))
            car_name = str(data.get('carName') or 'Turbo GT')[:28]
            with db_lock:
                conn = _get_db()
                try:
                    cur = conn.execute('SELECT * FROM grand_prix_scores WHERE username = ?', (uname,)).fetchone()
                    if cur:
                        best = min(float(cur['best_lap_sec']), lap_sec)
                        wins = int(cur['wins']) + (1 if won else 0)
                        trophies = int(cur['trophies']) + (3 if won else 1)
                        conn.execute(
                            'UPDATE grand_prix_scores SET display_name=?, best_lap_sec=?, wins=?, trophies=?, car_name=?, updated_at=? WHERE username=?',
                            (disp, best, wins, trophies, car_name, time.time(), uname),
                        )
                    else:
                        conn.execute(
                            'INSERT INTO grand_prix_scores (username, display_name, best_lap_sec, wins, trophies, car_name, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
                            (uname, disp, lap_sec, 1 if won else 0, 3 if won else 1, car_name, time.time()),
                        )
                    conn.commit()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True})
            return

        if clean_path == '/api/clubs/create':
            row = _get_account_by_token(str(data.get('token') or ''))
            if not row:
                self._send_json(401, {'ok': False, 'error': 'Sign in to create a Club!'})
                return
            name = str(data.get('name') or '').strip()[:28]
            emblem = str(data.get('emblem') or '🌸').strip()[:6] or '🌸'
            motto = str(data.get('motto') or '').strip()[:64]
            if len(name) < 2:
                self._send_json(400, {'ok': False, 'error': 'Club name must be at least 2 characters.'})
                return
            cid = f"club_{uuid.uuid4().hex[:8]}"
            club_house = create_default_house(cid, f"{name} Clubhouse")
            club_house['isPrivate'] = False
            with db_lock:
                conn = _get_db()
                try:
                    conn.execute(
                        'INSERT INTO clubs (id, name, emblem, motto, owner_username, bank_stars, house_json, created_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)',
                        (cid, name, emblem, motto, row['username'], json.dumps(club_house), time.time()),
                    )
                    conn.execute(
                        'INSERT OR REPLACE INTO club_members (club_id, username, role, joined_at) VALUES (?, ?, ?, ?)',
                        (cid, row['username'], 'founder', time.time()),
                    )
                    conn.commit()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'clubId': cid})
            return

        if clean_path == '/api/clubs/join':
            row = _get_account_by_token(str(data.get('token') or ''))
            cid = str(data.get('clubId') or '').strip()
            if not row or not cid:
                self._send_json(401, {'ok': False, 'error': 'Sign in to join a Club!'})
                return
            with db_lock:
                conn = _get_db()
                try:
                    ex = conn.execute('SELECT 1 FROM clubs WHERE id = ?', (cid,)).fetchone()
                    if not ex:
                        self._send_json(404, {'ok': False, 'error': 'Club not found.'})
                        return
                    conn.execute(
                        'INSERT OR IGNORE INTO club_members (club_id, username, role, joined_at) VALUES (?, ?, ?, ?)',
                        (cid, row['username'], 'member', time.time()),
                    )
                    conn.commit()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True})
            return

        if clean_path == '/api/clubs/bank':
            row = _get_account_by_token(str(data.get('token') or ''))
            cid = str(data.get('clubId') or '').strip()
            delta = int(data.get('delta') or 0)
            if not row or not cid or delta == 0:
                self._send_json(400, {'ok': False, 'error': 'Invalid club bank transaction.'})
                return
            with db_lock:
                conn = _get_db()
                try:
                    club = conn.execute('SELECT * FROM clubs WHERE id = ?', (cid,)).fetchone()
                    if not club:
                        self._send_json(404, {'ok': False, 'error': 'Club not found.'})
                        return
                    new_bal = int(club['bank_stars']) + delta
                    if new_bal < 0:
                        self._send_json(400, {'ok': False, 'error': 'Not enough Stars in Club Bank.'})
                        return
                    conn.execute('UPDATE clubs SET bank_stars = ? WHERE id = ?', (new_bal, cid))
                    conn.commit()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'bankStars': new_bal})
            return

        if clean_path == '/api/clubs/decorate':
            row = _get_account_by_token(str(data.get('token') or ''))
            cid = str(data.get('clubId') or '').strip()
            item = data.get('item')
            if not row or not cid or not isinstance(item, dict):
                self._send_json(400, {'ok': False, 'error': 'Invalid clubhouse item.'})
                return
            with db_lock:
                conn = _get_db()
                try:
                    club = conn.execute('SELECT * FROM clubs WHERE id = ?', (cid,)).fetchone()
                    if not club:
                        self._send_json(404, {'ok': False, 'error': 'Club not found.'})
                        return
                    h = json.loads(club['house_json'])
                    furn = h.get('furniture') or []
                    if len(furn) < 120:
                        item['uid'] = item.get('uid') or uuid.uuid4().hex[:8]
                        furn.append(item)
                        h['furniture'] = furn
                        conn.execute('UPDATE clubs SET house_json = ? WHERE id = ?', (json.dumps(h), cid))
                        conn.commit()
                finally:
                    conn.close()
            broadcast_room('clubhouse', {'type': 'clubhouse_sync', 'clubId': cid, 'furniture': h['furniture']})
            self._send_json(200, {'ok': True, 'furniture': h['furniture']})
            return

        if clean_path == '/api/contests/submit':
            row = _get_account_by_token(str(data.get('token') or ''))
            uname = row['username'] if row else f"guest_{_normalize_username(data.get('displayName') or 'player').lower() or 'player'}"
            disp = row['display_name'] if row else str(data.get('displayName') or 'Player')[:20]
            theme_id = str(data.get('themeId') or 'pastel_cafe')[:32]
            kind = str(data.get('kind') or 'avatar')[:16]
            title = str(data.get('title') or '').strip()[:42]
            preview_data = str(data.get('previewData') or '')[:350000]
            if not title:
                self._send_json(400, {'ok': False, 'error': 'Title is required.'})
                return
            eid = f"ce_{uuid.uuid4().hex[:10]}"
            with db_lock:
                conn = _get_db()
                try:
                    conn.execute(
                        'INSERT INTO contest_entries (id, theme_id, username, display_name, kind, title, preview_data, votes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)',
                        (eid, theme_id, uname, disp, kind, title, preview_data, time.time()),
                    )
                    conn.commit()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'id': eid})
            return

        if clean_path == '/api/contests/vote':
            row = _get_account_by_token(str(data.get('token') or ''))
            voter_key = row['username'] if row else str(data.get('voterKey') or 'guest')[:32]
            entry_id = str(data.get('entryId') or '').strip()
            with db_lock:
                conn = _get_db()
                try:
                    ent = conn.execute('SELECT * FROM contest_entries WHERE id = ?', (entry_id,)).fetchone()
                    if not ent:
                        self._send_json(404, {'ok': False, 'error': 'Entry not found.'})
                        return
                    prev = conn.execute('SELECT 1 FROM contest_votes WHERE theme_id = ? AND voter_key = ?', (ent['theme_id'], voter_key)).fetchone()
                    if prev:
                        self._send_json(409, {'ok': False, 'error': 'You already voted in this week theme!'})
                        return
                    conn.execute('INSERT INTO contest_votes (theme_id, voter_key, entry_id) VALUES (?, ?, ?)', (ent['theme_id'], voter_key, entry_id))
                    conn.execute('UPDATE contest_entries SET votes = votes + 1 WHERE id = ?', (entry_id,))
                    conn.commit()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True})
            return

        if clean_path == '/api/shops/claim':
            row = _get_account_by_token(str(data.get('token') or ''))
            booth_id = str(data.get('boothId') or '').strip()
            shop_name = str(data.get('shopName') or '').strip()[:36]
            owner_user = row['username'] if row else f"guest_{_normalize_username(data.get('displayName') or 'host').lower() or 'host'}"
            owner_disp = row['display_name'] if row else str(data.get('displayName') or 'Shopkeeper')[:20]
            if not booth_id or not shop_name:
                self._send_json(400, {'ok': False, 'error': 'Booth ID & shop name required.'})
                return
            with db_lock:
                conn = _get_db()
                try:
                    conn.execute(
                        'UPDATE player_shops SET owner_username=?, owner_display=?, shop_name=?, updated_at=? WHERE booth_id=?',
                        (owner_user, owner_disp, shop_name, time.time(), booth_id),
                    )
                    conn.commit()
                finally:
                    conn.close()
            broadcast_room('lobby', {'type': 'shops_updated'})
            self._send_json(200, {'ok': True})
            return

        if clean_path == '/api/shops/stock':
            booth_id = str(data.get('boothId') or '').strip()
            items = data.get('items')
            if not booth_id or not isinstance(items, list):
                self._send_json(400, {'ok': False, 'error': 'Invalid stock list.'})
                return
            with db_lock:
                conn = _get_db()
                try:
                    conn.execute(
                        'UPDATE player_shops SET items_json=?, updated_at=? WHERE booth_id=?',
                        (json.dumps(items[:16]), time.time(), booth_id),
                    )
                    conn.commit()
                finally:
                    conn.close()
            broadcast_room('lobby', {'type': 'shops_updated'})
            self._send_json(200, {'ok': True})
            return

        if clean_path == '/api/shops/buy':
            booth_id = str(data.get('boothId') or '').strip()
            item_id = str(data.get('itemId') or '').strip()
            with db_lock:
                conn = _get_db()
                try:
                    shop = conn.execute('SELECT * FROM player_shops WHERE booth_id = ?', (booth_id,)).fetchone()
                    if not shop:
                        self._send_json(404, {'ok': False, 'error': 'Booth not found.'})
                        return
                    items = json.loads(shop['items_json'] or '[]')
                    picked = next((x for x in items if x.get('id') == item_id), None)
                    if not picked:
                        self._send_json(404, {'ok': False, 'error': 'Item sold out!'})
                        return
                    new_items = [x for x in items if x.get('id') != item_id]
                    conn.execute('UPDATE player_shops SET items_json=?, updated_at=? WHERE booth_id=?', (json.dumps(new_items), time.time(), booth_id))
                    price = max(1, int(picked.get('price') or 3))
                    if shop['owner_username'] and not shop['owner_username'].startswith('guest_'):
                        sr = conn.execute('SELECT bag_json FROM accounts WHERE username = ?', (shop['owner_username'],)).fetchone()
                        if sr:
                            bag = json.loads(sr['bag_json'] or '{}')
                            bag['stars'] = int(bag.get('stars') or 0) + price
                            conn.execute('UPDATE accounts SET bag_json = ? WHERE username = ?', (json.dumps(bag), shop['owner_username']))
                    conn.commit()
                finally:
                    conn.close()
            if shop['owner_username']:
                send_to_username(shop['owner_username'], {'type': 'stars_earned', 'delta': price, 'reason': f"Shop sale: {picked.get('name')}"})
            broadcast_room('lobby', {'type': 'shops_updated'})
            self._send_json(200, {'ok': True, 'bought': picked})
            return

        if clean_path == '/api/cozygram/post':
            row = _get_account_by_token(str(data.get('token') or ''))
            uname = row['username'] if row else f"guest_{_normalize_username(data.get('displayName') or 'player').lower() or 'player'}"
            disp = row['display_name'] if row else str(data.get('displayName') or 'Player')[:20]
            world_name = str(data.get('worldName') or 'CozyVerse')[:40]
            caption = str(data.get('caption') or '').strip()[:160]
            tags = str(data.get('tags') or '').strip()[:80]
            img_data = str(data.get('imageData') or '')[:450000]
            if not caption or not img_data.startswith('data:image/'):
                self._send_json(400, {'ok': False, 'error': 'Photo and caption are required.'})
                return
            pid = f"cg_{uuid.uuid4().hex[:10]}"
            with db_lock:
                conn = _get_db()
                try:
                    conn.execute(
                        'INSERT INTO cozygram_posts (id, author_username, author_display, world_name, caption, tags, image_data, hearts, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)',
                        (pid, uname, disp, world_name, caption, tags, img_data, time.time()),
                    )
                    conn.commit()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'id': pid})
            return

        if clean_path == '/api/cozygram/heart':
            row = _get_account_by_token(str(data.get('token') or ''))
            user_key = row['username'] if row else str(data.get('voterKey') or 'guest')[:32]
            pid = str(data.get('postId') or '').strip()
            with db_lock:
                conn = _get_db()
                try:
                    ex = conn.execute('SELECT author_username, caption FROM cozygram_posts WHERE id = ?', (pid,)).fetchone()
                    if not ex:
                        self._send_json(404, {'ok': False, 'error': 'Post not found.'})
                        return
                    liked = conn.execute('SELECT 1 FROM cozygram_likes WHERE post_id=? AND user_key=?', (pid, user_key)).fetchone()
                    if liked:
                        self._send_json(409, {'ok': False, 'error': 'Already liked!'})
                        return
                    conn.execute('INSERT INTO cozygram_likes (post_id, user_key) VALUES (?, ?)', (pid, user_key))
                    conn.execute('UPDATE cozygram_posts SET hearts = hearts + 1 WHERE id = ?', (pid,))
                    conn.commit()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True})
            return

        if clean_path == '/api/auctions/create':
            row = _get_account_by_token(str(data.get('token') or ''))
            if not row:
                self._send_json(401, {'ok': False, 'error': 'Sign in to host an auction!'})
                return
            title = str(data.get('title') or '').strip()[:42]
            kind = str(data.get('kind') or 'fish')[:20]
            start_bid = max(1, min(1000, int(data.get('startBid') or 5)))
            payload = data.get('payload') or {}
            if not title:
                self._send_json(400, {'ok': False, 'error': 'Auction title required.'})
                return
            aid = f"auc_{uuid.uuid4().hex[:10]}"
            with db_lock:
                conn = _get_db()
                try:
                    conn.execute(
                        'INSERT INTO auctions (id, seller_username, seller_display, item_title, kind, payload_json, current_bid, highest_bidder, highest_bidder_display, ends_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                        (aid, row['username'], row['display_name'], title, kind, json.dumps(payload), start_bid, '', '', time.time() + 86400, time.time()),
                    )
                    conn.commit()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'id': aid})
            return

        if clean_path == '/api/auctions/bid':
            row = _get_account_by_token(str(data.get('token') or ''))
            aid = str(data.get('id') or '').strip()
            bid = max(1, int(data.get('bid') or 0))
            bidder_u = row['username'] if row else f"guest_{_normalize_username(data.get('displayName') or 'bidder').lower()}"
            bidder_d = row['display_name'] if row else str(data.get('displayName') or 'Bidder')[:20]
            with db_lock:
                conn = _get_db()
                try:
                    auc = conn.execute('SELECT * FROM auctions WHERE id = ?', (aid,)).fetchone()
                    if not auc:
                        self._send_json(404, {'ok': False, 'error': 'Auction not found.'})
                        return
                    if bid <= int(auc['current_bid']):
                        self._send_json(400, {'ok': False, 'error': f"Bid must exceed {auc['current_bid']} Stars!"})
                        return
                    conn.execute(
                        'UPDATE auctions SET current_bid=?, highest_bidder=?, highest_bidder_display=? WHERE id=?',
                        (bid, bidder_u, bidder_d, aid),
                    )
                    conn.commit()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'currentBid': bid, 'highestBidderDisplay': bidder_d})
            return

        if clean_path == '/api/prefabs/publish':
            row = _get_account_by_token(str(data.get('token') or ''))
            title = str(data.get('title') or '').strip()[:40]
            objs = data.get('objects')
            if not title or not isinstance(objs, list) or len(objs) == 0:
                self._send_json(400, {'ok': False, 'error': 'Need prefab title & at least 1 object.'})
                return
            pid = f"pf_{uuid.uuid4().hex[:10]}"
            with db_lock:
                conn = _get_db()
                try:
                    conn.execute(
                        'INSERT INTO prefab_packs (id, author_username, author_display, title, objects_json, created_at) VALUES (?, ?, ?, ?, ?, ?)',
                        (pid, row['username'] if row else 'creator', row['display_name'] if row else 'Creator', title, json.dumps(objs[:60]), time.time()),
                    )
                    conn.commit()
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'id': pid})
            return

        if clean_path == '/api/places/track':
            pid = _normalize_username(data.get('placeId') or '')
            ev = str(data.get('event') or 'play')
            if pid:
                with db_lock:
                    conn = _get_db()
                    try:
                        conn.execute('INSERT OR IGNORE INTO place_analytics (place_id, plays, likes, stars_earned) VALUES (?, 0, 0, 0)', (pid,))
                        if ev == 'like':
                            conn.execute('UPDATE place_analytics SET likes = likes + 1, stars_earned = stars_earned + 2 WHERE place_id = ?', (pid,))
                        else:
                            conn.execute('UPDATE place_analytics SET plays = plays + 1, stars_earned = stars_earned + 1 WHERE place_id = ?', (pid,))
                        conn.commit()
                    finally:
                        conn.close()
            self._send_json(200, {'ok': True})
            return

        self.send_error(404, 'Not Found')

    def do_GET(self):
        upgrade = self.headers.get('Upgrade', '').lower()
        raw_clean = self.path.split('?', 1)[0]
        clean_path = urllib.parse.unquote(raw_clean)
        query = urllib.parse.parse_qs(self.path.split('?', 1)[1]) if '?' in self.path else {}
        if upgrade == 'websocket' or clean_path == '/ws':
            if upgrade == 'websocket':
                self._handle_websocket()
                return
            self.send_error(400, 'Expected WebSocket Upgrade')
            return

        if clean_path == '/api/servers':
            self._send_json(200, {'servers': get_servers_snapshot()})
            return

        if clean_path == '/api/places/list':
            token = (query.get('token') or [''])[0]
            acc = _get_account_by_token(token)
            uname = acc['username'] if acc else None
            with db_lock:
                conn = _get_db()
                try:
                    mine = []
                    if uname:
                        rows = conn.execute(
                            'SELECT id, name, owner_username, is_public, updated_at FROM custom_places WHERE owner_username = ? ORDER BY updated_at DESC',
                            (uname,),
                        ).fetchall()
                        mine = [
                            {'id': r['id'], 'name': r['name'], 'owner': r['owner_username'], 'isPublic': bool(r['is_public']), 'updatedAt': r['updated_at']}
                            for r in rows
                        ]
                    pub_rows = conn.execute(
                        'SELECT id, name, owner_username, is_public, updated_at FROM custom_places WHERE is_public = 1 ORDER BY updated_at DESC LIMIT 30'
                    ).fetchall()
                    pub = [
                        {'id': r['id'], 'name': r['name'], 'owner': r['owner_username'], 'isPublic': True, 'updatedAt': r['updated_at']}
                        for r in pub_rows
                    ]
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'myPlaces': mine, 'publicPlaces': pub})
            return

        if clean_path == '/api/places/get':
            pid = _normalize_username((query.get('id') or [''])[0])
            with hosted_places_lock:
                live = live_hosted_places.get(pid)
            if live is not None:
                self._send_json(200, {'ok': True, 'place': live})
                return
            token = (query.get('token') or [''])[0]
            acc = _get_account_by_token(token)
            uname = acc['username'] if acc else None
            with db_lock:
                conn = _get_db()
                try:
                    r = conn.execute('SELECT * FROM custom_places WHERE id = ?', (pid,)).fetchone()
                finally:
                    conn.close()
            if not r or (not r['is_public'] and r['owner_username'] != uname):
                self._send_json(404, {'ok': False, 'error': 'Custom place not found.'})
                return
            self._send_json(200, {'ok': True, 'place': json.loads(r['data_json'])})
            return

        if clean_path == '/api/friends/list':
            token = (query.get('token') or [''])[0]
            acc = _get_account_by_token(token)
            if not acc:
                self._send_json(200, {'ok': True, 'friends': [], 'incomingRequests': [], 'outgoingRequests': []})
                return
            me_key = acc['username'].lower()
            online_map = get_online_user_map()
            friends = []
            incoming = []
            outgoing = []
            with db_lock:
                conn = _get_db()
                try:
                    rows = conn.execute(
                        'SELECT * FROM friendships WHERE user_a = ? OR user_b = ? ORDER BY created_at DESC',
                        (me_key, me_key),
                    ).fetchall()
                    for r in rows:
                        other = r['user_b'] if r['user_a'] == me_key else r['user_a']
                        orow = conn.execute('SELECT username, display_name FROM accounts WHERE username = ?', (other,)).fetchone()
                        disp = orow['display_name'] if orow else other
                        onl = online_map.get(other)
                        item = {
                            'username': other,
                            'displayName': disp,
                            'online': bool(onl),
                            'roomId': onl['roomId'] if onl else None,
                            'roomName': onl['roomName'] if onl else None,
                        }
                        if r['status'] == 'accepted':
                            friends.append(item)
                        elif r['requester'] == me_key:
                            outgoing.append(item)
                        else:
                            incoming.append(item)
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'friends': friends, 'incomingRequests': incoming, 'outgoingRequests': outgoing})
            return

        if clean_path == '/api/accounts/search':
            token = (query.get('token') or [''])[0]
            acc = _get_account_by_token(token)
            me_key = acc['username'].lower() if acc else ''
            q = (query.get('q') or [''])[0].strip().lower()
            like_q = f'%{q}%'
            results = []
            with db_lock:
                conn = _get_db()
                try:
                    rows = conn.execute(
                        'SELECT username, display_name FROM accounts WHERE (username LIKE ? OR LOWER(display_name) LIKE ?) ORDER BY updated_at DESC LIMIT 20',
                        (like_q, like_q),
                    ).fetchall()
                    for r in rows:
                        if r['username'].lower() != me_key:
                            results.append({'username': r['username'], 'displayName': r['display_name']})
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'accounts': results})
            return

        if clean_path == '/api/dms/history':
            token = (query.get('token') or [''])[0]
            with_user = _normalize_username((query.get('withUser') or [''])[0]).lower()
            acc = _get_account_by_token(token)
            if not acc or not with_user:
                self._send_json(200, {'ok': True, 'messages': []})
                return
            me_key = acc['username'].lower()
            msgs = []
            with db_lock:
                conn = _get_db()
                try:
                    rows = conn.execute(
                        '''SELECT sender_username, recipient_username, sender_display, text, created_at
                           FROM direct_messages
                           WHERE (sender_username = ? AND recipient_username = ?)
                              OR (sender_username = ? AND recipient_username = ?)
                           ORDER BY id DESC LIMIT 80''',
                        (me_key, with_user, with_user, me_key),
                    ).fetchall()
                    for r in reversed(rows):
                        msgs.append({
                            'fromUsername': r['sender_username'],
                            'toUsername': r['recipient_username'],
                            'fromDisplay': r['sender_display'],
                            'text': r['text'],
                            'createdAt': r['created_at'],
                        })
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'messages': msgs})
            return

        if clean_path == '/api/marketplace/list':
            kind_filter = (query.get('kind') or ['all'])[0]
            out = []
            with db_lock:
                conn = _get_db()
                try:
                    rows = conn.execute('SELECT * FROM marketplace_items ORDER BY created_at DESC LIMIT 80').fetchall()
                    for r in rows:
                        if kind_filter != 'all' and r['kind'] != kind_filter:
                            continue
                        out.append({
                            'id': r['id'],
                            'sellerUsername': r['seller_username'],
                            'sellerDisplay': r['seller_display'],
                            'title': r['title'],
                            'kind': r['kind'],
                            'price': r['price'],
                            'salesCount': r['sales_count'],
                            'createdAt': r['created_at'],
                        })
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'items': out})
            return

        if clean_path == '/api/racing/leaderboard':
            board = []
            with db_lock:
                conn = _get_db()
                try:
                    rows = conn.execute('SELECT * FROM grand_prix_scores ORDER BY trophies DESC, best_lap_sec ASC LIMIT 30').fetchall()
                    for r in rows:
                        board.append({
                            'username': r['username'],
                            'displayName': r['display_name'],
                            'bestLapSec': r['best_lap_sec'],
                            'wins': r['wins'],
                            'trophies': r['trophies'],
                            'carName': r['car_name'],
                        })
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'leaderboard': board})
            return

        if clean_path == '/api/clubs/list':
            token = (query.get('token') or [''])[0]
            acc = _get_account_by_token(token)
            me = acc['username'] if acc else None
            clubs_out = []
            with db_lock:
                conn = _get_db()
                try:
                    rows = conn.execute('SELECT * FROM clubs ORDER BY created_at DESC LIMIT 40').fetchall()
                    for r in rows:
                        mcnt = conn.execute('SELECT COUNT(*) AS c FROM club_members WHERE club_id = ?', (r['id'],)).fetchone()['c']
                        is_mem = bool(me and conn.execute('SELECT 1 FROM club_members WHERE club_id=? AND username=?', (r['id'], me)).fetchone())
                        clubs_out.append({
                            'id': r['id'],
                            'name': r['name'],
                            'emblem': r['emblem'],
                            'motto': r['motto'],
                            'owner': r['owner_username'],
                            'bankStars': r['bank_stars'],
                            'memberCount': mcnt,
                            'isMember': is_mem,
                            'house': json.loads(r['house_json']),
                        })
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'clubs': clubs_out})
            return

        if clean_path == '/api/contests/current':
            week_idx = int(time.time() // (7 * 86400))
            themes = [
                {'id': f'pastel_cafe_w{week_idx}', 'title': 'Best Pastel Cafe & Cozy Hangout', 'desc': 'Submit your cutest pastel interior design or cozy outfit!'},
                {'id': f'cyber_street_w{week_idx}', 'title': 'Cyberpunk Streetwear & Neon Pad', 'desc': 'Show off neon glowing rooms or futuristic outfits!'},
            ]
            active_theme = themes[week_idx % len(themes)]
            entries = []
            with db_lock:
                conn = _get_db()
                try:
                    rows = conn.execute(
                        'SELECT * FROM contest_entries WHERE theme_id = ? ORDER BY votes DESC, created_at DESC LIMIT 30',
                        (active_theme['id'],),
                    ).fetchall()
                    for r in rows:
                        entries.append({
                            'id': r['id'],
                            'displayName': r['display_name'],
                            'kind': r['kind'],
                            'title': r['title'],
                            'previewData': r['preview_data'],
                            'votes': r['votes'],
                        })
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'theme': active_theme, 'entries': entries})
            return

        if clean_path == '/api/shops/list':
            shops = []
            with db_lock:
                conn = _get_db()
                try:
                    rows = conn.execute('SELECT * FROM player_shops ORDER BY booth_id ASC').fetchall()
                    for r in rows:
                        shops.append({
                            'boothId': r['booth_id'],
                            'ownerUsername': r['owner_username'],
                            'ownerDisplay': r['owner_display'],
                            'shopName': r['shop_name'],
                            'items': json.loads(r['items_json'] or '[]'),
                        })
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'shops': shops})
            return

        if clean_path == '/api/street/lots':
            lots = []
            with db_lock:
                conn = _get_db()
                try:
                    rows = conn.execute(
                        'SELECT username, display_name, house_json FROM accounts WHERE house_json IS NOT NULL ORDER BY updated_at DESC LIMIT 15'
                    ).fetchall()
                    for r in rows:
                        try:
                            h = json.loads(r['house_json'])
                        except Exception:
                            h = None
                        if isinstance(h, dict):
                            lots.append({
                                'ownerUsername': r['username'],
                                'ownerName': r['display_name'],
                                'theme': h.get('theme') or {},
                                'furnitureCount': len(h.get('furniture') or []),
                                'code': h.get('code') or '',
                            })
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'lots': lots})
            return

        if clean_path == '/api/cozygram/feed':
            posts = []
            ranks = {}
            with db_lock:
                conn = _get_db()
                try:
                    rows = conn.execute('SELECT * FROM cozygram_posts ORDER BY created_at DESC LIMIT 40').fetchall()
                    for r in rows:
                        au = r['author_username']
                        ranks[au] = ranks.get(au, 0) + int(r['hearts'])
                        posts.append({
                            'id': r['id'],
                            'authorUsername': au,
                            'authorDisplay': r['author_display'],
                            'worldName': r['world_name'],
                            'caption': r['caption'],
                            'tags': r['tags'],
                            'imageData': r['image_data'],
                            'hearts': r['hearts'],
                            'createdAt': r['created_at'],
                        })
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'posts': posts, 'creatorHearts': ranks})
            return

        if clean_path == '/api/auctions/list':
            items = []
            with db_lock:
                conn = _get_db()
                try:
                    rows = conn.execute('SELECT * FROM auctions ORDER BY created_at DESC LIMIT 40').fetchall()
                    for r in rows:
                        items.append({
                            'id': r['id'],
                            'sellerDisplay': r['seller_display'],
                            'title': r['item_title'],
                            'kind': r['kind'],
                            'currentBid': r['current_bid'],
                            'highestBidderDisplay': r['highest_bidder_display'] or 'No bids yet',
                        })
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'auctions': items})
            return

        if clean_path == '/api/prefabs/list':
            packs = []
            with db_lock:
                conn = _get_db()
                try:
                    rows = conn.execute('SELECT * FROM prefab_packs ORDER BY created_at DESC LIMIT 30').fetchall()
                    for r in rows:
                        packs.append({
                            'id': r['id'],
                            'authorDisplay': r['author_display'],
                            'title': r['title'],
                            'objects': json.loads(r['objects_json'] or '[]'),
                        })
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'prefabs': packs})
            return

        if clean_path == '/api/places/versions':
            pid = _normalize_username((query.get('placeId') or [''])[0])
            vers = []
            with db_lock:
                conn = _get_db()
                try:
                    rows = conn.execute('SELECT id, created_at FROM place_versions WHERE place_id = ? ORDER BY id DESC LIMIT 12', (pid,)).fetchall()
                    for r in rows:
                        vers.append({'versionId': r['id'], 'createdAt': r['created_at']})
                finally:
                    conn.close()
            self._send_json(200, {'ok': True, 'versions': vers})
            return

        if clean_path == '/api/places/restore_version':
            vid = int((query.get('versionId') or ['0'])[0] or 0)
            with db_lock:
                conn = _get_db()
                try:
                    row = conn.execute('SELECT data_json FROM place_versions WHERE id = ?', (vid,)).fetchone()
                finally:
                    conn.close()
            if not row:
                self._send_json(404, {'ok': False, 'error': 'Version not found.'})
                return
            self._send_json(200, {'ok': True, 'place': json.loads(row['data_json'])})
            return

        if clean_path == '/api/places/analytics':
            token = (query.get('token') or [''])[0]
            acc = _get_account_by_token(token)
            stats = []
            if acc:
                with db_lock:
                    conn = _get_db()
                    try:
                        rows = conn.execute(
                            '''SELECT p.id, p.name, COALESCE(a.plays, 0) AS plays, COALESCE(a.likes, 0) AS likes, COALESCE(a.stars_earned, 0) AS stars_earned
                               FROM custom_places p LEFT JOIN place_analytics a ON p.id = a.place_id
                               WHERE p.owner_username = ? ORDER BY p.updated_at DESC''',
                            (acc['username'],),
                        ).fetchall()
                        for r in rows:
                            stats.append({'id': r['id'], 'name': r['name'], 'plays': r['plays'], 'likes': r['likes'], 'starsEarned': r['stars_earned']})
                    finally:
                        conn.close()
            self._send_json(200, {'ok': True, 'analytics': stats})
            return

        if clean_path == '/api/server/storage-status':
            with db_lock:
                conn = _get_db()
                try:
                    cnt = conn.execute('SELECT COUNT(*) FROM accounts').fetchone()[0]
                finally:
                    conn.close()
            provider = _get_cloud_provider()
            mode = 'cloud_sync' if provider else ('persistent_disk' if DB_PATH.startswith('/var/data') or 'COZYVERSE_DB' in os.environ else 'sqlite_server')
            self._send_json(200, {
                'ok': True,
                'mode': mode,
                'cloudProvider': provider,
                'dbPath': DB_PATH,
                'accountCount': cnt,
                'lastCloudSyncAt': _cloud_last_sync_at or None,
                'lastCloudError': _cloud_last_error,
            })
            return

        if clean_path == '/api/account/export':
            token = (query.get('token') or [''])[0]
            acc = _get_account_by_token(token)
            if not acc:
                self._send_json(401, {'ok': False, 'error': 'Sign in first to export your server account.'})
                return
            with db_lock:
                conn = _get_db()
                try:
                    p_rows = conn.execute('SELECT id, name, data_json, is_public FROM custom_places WHERE owner_username = ?', (acc['username'],)).fetchall()
                finally:
                    conn.close()
            places_out = [{'id': r['id'], 'name': r['name'], 'isPublic': bool(r['is_public']), 'data': json.loads(r['data_json'])} for r in p_rows]
            self._send_json(200, {'ok': True, 'account': _serialize_account(acc), 'customPlaces': places_out, 'exportedAt': time.time()})
            return

        if clean_path == '/health':
            body = b'OK'
            self.send_response(200)
            self.send_header('Content-Type', 'text/plain')
            self.send_header('Content-Length', '2')
            self.end_headers()
            self.wfile.write(body)
            return

        self._serve_static()

    _static_cache = {}
    _static_cache_lock = threading.Lock()
    _compressible_exts = {'.html', '.js', '.css', '.json', '.webmanifest', '.obj', '.svg'}

    def _serve_static(self):
        req_path = urllib.parse.unquote(self.path.split('?', 1)[0])
        if req_path == '/':
            req_path = '/index.html'

        safe_rel = os.path.normpath(req_path.lstrip('/'))
        if safe_rel.startswith('..'):
            self.send_error(403, 'Forbidden')
            return

        file_path = os.path.join(ROOT, safe_rel)
        if not os.path.isfile(file_path):
            self.send_error(404, 'Not Found')
            return

        st = os.stat(file_path)
        etag = f'"{st.st_mtime_ns}-{st.st_size}"'
        if self.headers.get('If-None-Match') == etag:
            self.send_response(304)
            self.send_header('ETag', etag)
            self.send_header('Cache-Control', 'public, max-age=600' if safe_rel.startswith('assets') else 'public, max-age=60, must-revalidate')
            self.end_headers()
            return

        ext = os.path.splitext(file_path)[1].lower()
        content_type = MIME_TYPES.get(ext, 'application/octet-stream')
        with self._static_cache_lock:
            entry = self._static_cache.get(file_path)
            if not entry or entry[0] != st.st_mtime_ns or entry[1] != st.st_size:
                with open(file_path, 'rb') as f:
                    raw = f.read()
                gz = gzip.compress(raw, compresslevel=6) if ext in self._compressible_exts and len(raw) >= 512 else None
                entry = (st.st_mtime_ns, st.st_size, raw, gz)
                if len(self._static_cache) > 128:
                    self._static_cache.clear()
                self._static_cache[file_path] = entry

        _, _, raw, gz = entry
        accepts_gzip = 'gzip' in (self.headers.get('Accept-Encoding') or '').lower()
        use_gzip = gz is not None and accepts_gzip
        payload = gz if use_gzip else raw

        self.send_response(200)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(payload)))
        self.send_header('ETag', etag)
        self.send_header('Vary', 'Accept-Encoding')
        if use_gzip:
            self.send_header('Content-Encoding', 'gzip')
        self.send_header('Cache-Control', 'public, max-age=600' if safe_rel.startswith('assets') else 'public, max-age=60, must-revalidate')
        self.end_headers()
        try:
            self.wfile.write(payload)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _handle_websocket(self):
        ws_key = self.headers.get('Sec-WebSocket-Key')
        if not ws_key:
            self.send_error(400, 'Missing Sec-WebSocket-Key')
            return

        accept_val = base64.b64encode(
            hashlib.sha1((ws_key.strip() + WS_MAGIC).encode('utf-8')).digest()
        ).decode('ascii')

        self.send_response(101, 'Switching Protocols')
        self.send_header('Upgrade', 'websocket')
        self.send_header('Connection', 'Upgrade')
        self.send_header('Sec-WebSocket-Accept', accept_val)
        self.end_headers()
        self.close_connection = True

        client_id = uuid.uuid4().hex[:10]
        conn = self.connection
        conn.settimeout(None)

        query = urllib.parse.parse_qs(self.path.split('?', 1)[1]) if '?' in self.path else {}
        ws_token = (query.get('token') or [''])[0]
        bound_acc = _get_account_by_token(ws_token) if ws_token else None

        default_name = bound_acc['display_name'] if bound_acc else f'Cutie_{client_id[:4].upper()}'
        bound_username = bound_acc['username'] if bound_acc else None
        house = None
        if bound_acc and bound_acc['house_json']:
            try:
                loaded_h = json.loads(bound_acc['house_json'])
                if isinstance(loaded_h, dict) and loaded_h.get('code'):
                    loaded_h['ownerId'] = client_id
                    loaded_h['ownerName'] = default_name
                    house = loaded_h
            except Exception:
                house = None
        with houses_lock:
            if not house:
                house = create_default_house(client_id, default_name)
            houses[house['code']] = house

        entry = {
            'conn': conn,
            'send_lock': threading.Lock(),
            'house_code': house['code'],
            'username': bound_username,
            'player': {
                'id': client_id,
                'name': default_name,
                'roomId': 'lobby',
                'pos': [0, 0, 7.2],
                'rotY': 3.14159,
                'anim': 'idle',
                'seatId': None,
                'avatar': None,
                'pet': None,
                'voiceEnabled': False,
            },
        }

        with clients_lock:
            existing_players = [
                c['player']
                for cid, c in clients.items()
                if cid != client_id and c['player']['roomId'] == 'lobby'
            ]
            clients[client_id] = entry

        try:
            send_to_client(entry, {
                'type': 'welcome',
                'id': client_id,
                'roomId': 'lobby',
                'serverInfo': public_servers['lobby'],
                'servers': get_servers_snapshot(),
                'myHouse': house,
                'players': existing_players,
            })
            broadcast_all({'type': 'servers_list', 'servers': get_servers_snapshot()})

            while True:
                opcode, payload = ws_read_message(conn)
                if opcode == 0x8:
                    break
                elif opcode == 0x9:
                    with entry['send_lock']:
                        conn.sendall(ws_encode_pong(payload))
                elif opcode == 0x1:
                    try:
                        msg = json.loads(payload.decode('utf-8'))
                    except Exception:
                        continue
                    self._process_ws_message(client_id, entry, msg)
        except Exception:
            pass
        finally:
            remove_client(client_id)

    def _bind_account_to_ws(self, client_id: str, entry: dict, token: str):
        row = _get_account_by_token(token)
        if not row:
            return
        entry['username'] = row['username']
        entry['player']['name'] = row['display_name']
        acc = _serialize_account(row)
        if isinstance(acc.get('house'), dict) and acc['house'].get('code'):
            saved_h = json.loads(json.dumps(acc['house']))
            saved_h['ownerId'] = client_id
            saved_h['ownerName'] = row['display_name']
            with houses_lock:
                houses[saved_h['code']] = saved_h
            entry['house_code'] = saved_h['code']
            try:
                send_to_client(entry, {'type': 'my_house_sync', 'house': saved_h})
            except Exception:
                pass

    def _process_ws_message(self, client_id: str, entry: dict, msg: dict):
        mtype = msg.get('type')
        player = entry['player']
        room_id = player['roomId']

        if mtype == 'hello':
            if isinstance(msg.get('token'), str) and msg['token']:
                self._bind_account_to_ws(client_id, entry, msg['token'])
            if isinstance(msg.get('name'), str) and msg['name'].strip():
                player['name'] = msg['name'].strip()[:20]
                with houses_lock:
                    h = houses.get(entry['house_code'])
                    if h:
                        h['ownerName'] = player['name']
            if isinstance(msg.get('avatar'), dict):
                player['avatar'] = msg['avatar']
            if isinstance(msg.get('pet'), dict) or msg.get('pet') is None:
                player['pet'] = msg.get('pet')
            if isinstance(msg.get('pos'), list):
                player['pos'] = msg['pos']
            if isinstance(msg.get('rotY'), (int, float)):
                player['rotY'] = msg['rotY']
            broadcast_room(room_id, {'type': 'player_join', 'player': player}, exclude_id=client_id)

        elif mtype == 'auth_bind':
            if isinstance(msg.get('token'), str) and msg['token']:
                self._bind_account_to_ws(client_id, entry, msg['token'])
            else:
                entry['username'] = None

        elif mtype == 'state':
            if isinstance(msg.get('pos'), list):
                player['pos'] = msg['pos']
            if isinstance(msg.get('rotY'), (int, float)):
                player['rotY'] = msg['rotY']
            if isinstance(msg.get('anim'), str):
                player['anim'] = msg['anim']
            player['seatId'] = msg.get('seatId')
            broadcast_room(room_id, {
                'type': 'player_state',
                'id': client_id,
                'pos': player['pos'],
                'rotY': player['rotY'],
                'anim': player['anim'],
                'seatId': player['seatId'],
            }, exclude_id=client_id)

        elif mtype == 'avatar':
            if isinstance(msg.get('name'), str) and msg['name'].strip():
                player['name'] = msg['name'].strip()[:20]
                with houses_lock:
                    h = houses.get(entry['house_code'])
                    if h:
                        h['ownerName'] = player['name']
            if isinstance(msg.get('avatar'), dict):
                player['avatar'] = msg['avatar']
            broadcast_room(room_id, {
                'type': 'player_avatar',
                'id': client_id,
                'name': player['name'],
                'avatar': player['avatar'],
            }, exclude_id=client_id)

        elif mtype == 'pet':
            player['pet'] = msg.get('pet')
            broadcast_room(room_id, {
                'type': 'player_pet',
                'id': client_id,
                'pet': player['pet'],
            }, exclude_id=client_id)

        elif mtype == 'chat':
            # Raw unfiltered text — moderation is toggled locally by each receiver
            text = str(msg.get('text', '')).strip()[:160]
            if text:
                broadcast_room(room_id, {
                    'type': 'player_chat',
                    'id': client_id,
                    'name': player['name'],
                    'text': text,
                    'msgId': msg.get('msgId'),
                })

        elif mtype == 'create_server':
            srv_name = str(msg.get('name', '')).strip()[:32]
            aesthetic = str(msg.get('aesthetic', 'cutecore'))
            mood = str(msg.get('mood', 'sunset'))
            if not srv_name:
                srv_name = f"{player['name']}'s Lounge"
            sid = f"srv-{uuid.uuid4().hex[:6]}"
            with servers_lock:
                if len(public_servers) < 25:
                    public_servers[sid] = {
                        'id': sid,
                        'name': srv_name,
                        'aesthetic': aesthetic,
                        'mood': mood,
                        'maxPlayers': 24,
                        'isOfficial': False,
                    }
                else:
                    send_to_client(entry, {
                        'type': 'join_error',
                        'message': 'Public server limit reached (max 25).',
                    })
                    return
            broadcast_all({'type': 'servers_list', 'servers': get_servers_snapshot()})
            self._process_ws_message(client_id, entry, {'type': 'join_room', 'roomId': sid})

        elif mtype == 'join_room':
            target_room = msg.get('roomId')
            code = str(msg.get('code', '')).strip().upper()
            house_data = None
            server_info = None

            if target_room:
                with servers_lock:
                    srv = public_servers.get(target_room)
                if not srv:
                    send_to_client(entry, {
                        'type': 'join_error',
                        'message': 'Public server not found.',
                    })
                    return
                with clients_lock:
                    current_count = sum(
                        1 for c in clients.values() if c['player']['roomId'] == target_room
                    )
                if current_count >= srv.get('maxPlayers', 24):
                    send_to_client(entry, {
                        'type': 'join_error',
                        'message': f"{srv['name']} is full!",
                    })
                    return
                new_room = target_room
                server_info = srv
                spawn_pos = [0, 0, 0] if srv.get('isObby') else [0, 0, 7.2]
            else:
                with houses_lock:
                    h = houses.get(code)
                    if not h:
                        send_to_client(entry, {
                            'type': 'join_error',
                            'message': f'House code "{code}" was not found.',
                        })
                        return
                    if h['isPrivate'] and h['ownerId'] != client_id:
                        send_to_client(entry, {
                            'type': 'join_error',
                            'message': f"{h['ownerName']}'s house is set to Private!",
                        })
                        return
                    house_data = json.loads(json.dumps(h))
                new_room = f'house:{code}'
                spawn_pos = [0, 0, 6.2]

            if new_room == room_id:
                return

            broadcast_room(room_id, {'type': 'player_leave', 'id': client_id}, exclude_id=client_id)

            player['roomId'] = new_room
            player['pos'] = spawn_pos
            player['rotY'] = 3.14159
            player['seatId'] = None
            player['anim'] = 'idle'

            with clients_lock:
                room_players = [
                    c['player']
                    for cid, c in clients.items()
                    if cid != client_id and c['player']['roomId'] == new_room
                ]

            send_to_client(entry, {
                'type': 'room_state',
                'roomId': new_room,
                'serverInfo': server_info,
                'house': house_data,
                'players': room_players,
                'isOwner': bool(house_data and house_data['ownerId'] == client_id),
            })
            broadcast_room(new_room, {'type': 'player_join', 'player': player}, exclude_id=client_id)
            broadcast_all({'type': 'servers_list', 'servers': get_servers_snapshot()})

        elif mtype == 'house_settings':
            with houses_lock:
                h = houses.get(entry['house_code'])
                if not h or h['ownerId'] != client_id:
                    return
                if isinstance(msg.get('isPrivate'), bool):
                    h['isPrivate'] = msg['isPrivate']
                if isinstance(msg.get('theme'), dict):
                    h['theme'].update(msg['theme'])
                if isinstance(msg.get('furniture'), list) and len(msg['furniture']) <= 160:
                    h['furniture'] = msg['furniture']
                snapshot = json.loads(json.dumps(h))

            _persist_account_house(entry.get('username'), snapshot)
            send_to_client(entry, {'type': 'my_house_sync', 'house': snapshot})
            broadcast_room(f"house:{snapshot['code']}", {
                'type': 'house_updated',
                'house': snapshot,
            })

        elif mtype == 'house_decorate':
            with houses_lock:
                h = houses.get(entry['house_code'])
                if not h or h['ownerId'] != client_id:
                    return
                action = msg.get('action')
                item = msg.get('item')
                uid = msg.get('uid')

                if action == 'add' and isinstance(item, dict):
                    item['uid'] = item.get('uid') or uuid.uuid4().hex[:8]
                    if len(h['furniture']) < 160:
                        h['furniture'].append(item)
                elif action == 'update' and isinstance(item, dict):
                    for existing in h['furniture']:
                        if existing.get('uid') == item.get('uid'):
                            existing['x'] = item.get('x', existing['x'])
                            existing['z'] = item.get('z', existing['z'])
                            if 'y' in item:
                                existing['y'] = item['y']
                            existing['rotY'] = item.get('rotY', existing['rotY'])
                            break
                elif action == 'delete' and uid:
                    h['furniture'] = [f for f in h['furniture'] if f.get('uid') != uid]

                furniture_copy = json.loads(json.dumps(h['furniture']))
                house_snapshot = json.loads(json.dumps(h))

            _persist_account_house(entry.get('username'), house_snapshot)
            broadcast_room(f"house:{entry['house_code']}", {
                'type': 'house_furniture',
                'furniture': furniture_copy,
            })

        elif mtype == 'voice_state':
            player['voiceEnabled'] = bool(msg.get('enabled'))
            broadcast_room(room_id, {
                'type': 'player_voice_state',
                'id': client_id,
                'enabled': player['voiceEnabled'],
            }, exclude_id=client_id)

        elif mtype == 'rtc_signal':
            target_id = msg.get('targetId')
            if target_id:
                send_to_id(target_id, {
                    'type': 'rtc_signal',
                    'fromId': client_id,
                    'signal': msg.get('signal'),
                })

        elif mtype == 'friend_call_signal':
            target_user = _normalize_username(msg.get('targetUsername') or '').lower()
            me_user = (entry.get('username') or '').lower()
            if target_user and me_user:
                send_to_username(target_user, {
                    'type': 'friend_call_signal',
                    'fromUsername': me_user,
                    'fromDisplay': entry.get('display_name') or player['name'],
                    'signal': msg.get('signal'),
                })

        elif mtype == 'pet_trade_offer':
            target_id = msg.get('targetId')
            offered_pet = msg.get('offeredPet')
            trade_id = str(msg.get('tradeId') or uuid.uuid4().hex[:10])[:24]
            if target_id and isinstance(offered_pet, dict):
                send_to_id(target_id, {
                    'type': 'pet_trade_offer',
                    'tradeId': trade_id,
                    'fromId': client_id,
                    'fromName': player['name'],
                    'offeredPet': offered_pet,
                })

        elif mtype == 'pet_trade_accept':
            target_id = msg.get('targetId')
            offered_pet = msg.get('offeredPet')
            counter_pet = msg.get('counterPet')
            trade_id = str(msg.get('tradeId') or '')[:24]
            if target_id and isinstance(offered_pet, dict) and isinstance(counter_pet, dict):
                send_to_id(target_id, {
                    'type': 'pet_trade_accept',
                    'tradeId': trade_id,
                    'fromId': client_id,
                    'fromName': player['name'],
                    'offeredPet': offered_pet,
                    'counterPet': counter_pet,
                })

        elif mtype == 'pet_trade_decline':
            target_id = msg.get('targetId')
            trade_id = str(msg.get('tradeId') or '')[:24]
            if target_id:
                send_to_id(target_id, {
                    'type': 'pet_trade_decline',
                    'tradeId': trade_id,
                    'fromId': client_id,
                    'fromName': player['name'],
                })

        elif mtype == 'concert_fx':
            broadcast_room('concert_arena', {
                'type': 'concert_fx',
                'fxKind': str(msg.get('fxKind') or 'lights')[:24],
                'value': msg.get('value'),
                'senderName': player['name'],
            })

        elif mtype == 'street_doorbell':
            broadcast_room('shared_street', {
                'type': 'street_doorbell',
                'lotNum': int(msg.get('lotNum') or 1),
                'ownerName': str(msg.get('ownerName') or 'Neighbor')[:24],
                'fromName': player['name'],
            })

        elif mtype == 'studio_coop_sync':
            coop_room = str(msg.get('coopId') or 'global_coop')[:32]
            entry['coop_room'] = coop_room
            with clients_lock:
                targets = [
                    c for cid, c in clients.items()
                    if cid != client_id and c.get('coop_room') == coop_room
                ]
            pkt = {
                'type': 'studio_coop_sync',
                'fromId': client_id,
                'fromName': player['name'],
                'coopId': coop_room,
                'op': msg.get('op'),
                'payload': msg.get('payload'),
            }
            for t in targets:
                try:
                    send_to_client(t, pkt)
                except Exception:
                    pass

        elif mtype == 'race_finish_announce':
            broadcast_room('sunset_speedway', {
                'type': 'player_chat',
                'id': 'system',
                'name': '🏁 Grand Prix',
                'text': f"{player['name']} finished a lap in {msg.get('lapSec', '?')}s! 🏆",
                'msgId': f"gp_{uuid.uuid4().hex[:6]}",
            })

        elif mtype == 'radio_broadcast':
            broadcast_all({
                'type': 'radio_broadcast',
                'trackIdx': int(msg.get('trackIdx') or 0),
                'trackTitle': str(msg.get('trackTitle') or '')[:48],
                'senderName': player['name'],
            })

        elif mtype == 'world_boss_hit':
            dmg = max(1, min(35, int(msg.get('damage') or 10)))
            broadcast_room(room_id, {
                'type': 'world_boss_update',
                'damage': dmg,
                'attackerName': player['name'],
            })

        elif mtype == 'party_warp':
            broadcast_all({
                'type': 'party_warp',
                'partyCode': str(msg.get('partyCode') or '')[:16],
                'roomId': str(msg.get('roomId') or 'lobby')[:48],
                'senderName': player['name'],
            })

        elif mtype == 'host_kick_player':
            target_id = msg.get('targetId')
            if target_id:
                send_to_id(target_id, {
                    'type': 'host_kicked',
                    'fromName': player['name'],
                    'reason': 'Host removed you to Grand Lobby.',
                })


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def get_lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return None


def main():
    server = ThreadingHTTPServer((HOST, PORT), HangoutRequestHandler)
    local_url = f'http://127.0.0.1:{PORT}/'
    lan_ip = get_lan_ip()

    print(f'Cutecore Hangout Standalone Website running at {local_url}')
    if lan_ip:
        print(f'LAN URL: http://{lan_ip}:{PORT}/')
    print('For cross-network multiplayer & voice chat, deploy with HTTPS or run:')
    print(f'  cloudflared tunnel --url http://127.0.0.1:{PORT}')

    if os.environ.get('NO_OPEN_BROWSER') != '1':
        try:
            webbrowser.open(local_url)
        except Exception:
            pass

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nShutting down server.')
        server.shutdown()


if __name__ == '__main__':
    main()
