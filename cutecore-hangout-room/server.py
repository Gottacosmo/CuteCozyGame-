#!/usr/bin/env python3
"""
Standalone HTTP + RFC 6455 WebSocket cross-network multiplayer server for the
Pink Cutecore Hangout Website (Public Servers, Customizable Houses, Pets, Voice Chat).
Pure Python 3 standard library — ready for local, LAN, Docker, or Cloud HTTPS hosting.
"""

import base64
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
import urllib.parse
import uuid
import webbrowser

PORT = int(os.environ.get('PORT', '8123'))
HOST = os.environ.get('HOST', '0.0.0.0')
ROOT = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.environ.get('COZYVERSE_DB', os.path.join(ROOT, 'data', 'cozyverse.db'))
WS_MAGIC = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'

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
            # Backfill legacy single-token sessions into account_sessions
            conn.execute('''
                INSERT OR IGNORE INTO account_sessions (token, username, created_at)
                SELECT token, username, updated_at FROM accounts WHERE token IS NOT NULL AND token != ''
            ''')
            conn.commit()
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
            'wallColor': '#f9c2d6',
            'floorStyle': 'pink_tiles',
            'trimColor': '#ffffff',
            'lighting': 'sunset',
        },
        'furniture': [
            {'uid': 'f1', 'type': 'pastel_sofa', 'x': -4.2, 'z': -2.2, 'rotY': 1.57},
            {'uid': 'f2', 'type': 'coffee_table', 'x': -2.0, 'z': -2.2, 'rotY': 0.0},
            {'uid': 'f3', 'type': 'fluffy_rug', 'x': -2.4, 'z': -2.2, 'rotY': 0.0},
            {'uid': 'f4', 'type': 'tv_stand', 'x': 0.3, 'z': -2.2, 'rotY': -1.57},
            {'uid': 'f5', 'type': 'canopy_bed', 'x': 5.6, 'z': -5.6, 'rotY': 0.0},
            {'uid': 'f6', 'type': 'vanity_mirror', 'x': 7.5, 'z': -1.5, 'rotY': -1.57},
            {'uid': 'f7', 'type': 'beanbag_pink', 'x': -5.8, 'z': 4.8, 'rotY': 0.8},
            {'uid': 'f8', 'type': 'beanbag_white', 'x': -3.6, 'z': 5.8, 'rotY': 2.2},
            {'uid': 'f9', 'type': 'boba_counter', 'x': 4.8, 'z': 5.2, 'rotY': 3.14},
            {'uid': 'f10', 'type': 'bookshelf', 'x': -8.1, 'z': 1.5, 'rotY': 1.57},
            {'uid': 'f11', 'type': 'blossom_plant', 'x': -7.6, 'z': -6.8, 'rotY': 0.0},
            {'uid': 'f12', 'type': 'blossom_plant', 'x': 7.6, 'z': 6.8, 'rotY': 0.0},
            {'uid': 'f13', 'type': 'floor_lamp', 'x': -7.4, 'z': 5.8, 'rotY': 0.0},
            {'uid': 'f14', 'type': 'neon_heart', 'x': 1.8, 'z': -8.6, 'rotY': 0.0},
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

    def _send_json(self, status: int, payload: dict):
        body = json.dumps(payload).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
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
            return

        if clean_path == '/api/auth/session':
            token = str(data.get('token') or '')
            row = _get_account_by_token(token)
            if not row:
                self._send_json(401, {'ok': False, 'error': 'Session expired.'})
                return
            self._send_json(200, {'ok': True, 'token': token, 'account': _serialize_account(row)})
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

        if clean_path == '/health':
            body = b'OK'
            self.send_response(200)
            self.send_header('Content-Type', 'text/plain')
            self.send_header('Content-Length', '2')
            self.end_headers()
            self.wfile.write(body)
            return

        self._serve_static()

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

        ext = os.path.splitext(file_path)[1].lower()
        content_type = MIME_TYPES.get(ext, 'application/octet-stream')
        with open(file_path, 'rb') as f:
            data = f.read()

        self.send_response(200)
        self.send_header('Content-Type', content_type)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'public, max-age=120' if safe_rel.startswith('assets') else 'no-cache')
        self.end_headers()
        try:
            self.wfile.write(data)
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
                if isinstance(msg.get('furniture'), list) and len(msg['furniture']) <= 80:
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
                    if len(h['furniture']) < 80:
                        h['furniture'].append(item)
                elif action == 'update' and isinstance(item, dict):
                    for existing in h['furniture']:
                        if existing.get('uid') == item.get('uid'):
                            existing['x'] = item.get('x', existing['x'])
                            existing['z'] = item.get('z', existing['z'])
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
