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
import socket
import socketserver
import struct
import threading
import urllib.parse
import uuid
import webbrowser

PORT = int(os.environ.get('PORT', '8123'))
HOST = os.environ.get('HOST', '0.0.0.0')
ROOT = os.path.dirname(os.path.abspath(__file__))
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
}

clients_lock = threading.Lock()
clients = {}  # client_id -> { 'conn', 'send_lock', 'house_code', 'player' }

houses_lock = threading.Lock()
houses = {}  # code -> house_dict

servers_lock = threading.Lock()
public_servers = {
    'sakura_pond': {'id': 'sakura_pond', 'name': 'Sakura River & Pond', 'aesthetic': 'cutecore', 'mood': 'sunset', 'maxPlayers': 30, 'isOfficial': True},
    'city_market': {'id': 'city_market', 'name': 'Sunset City & Grocery', 'aesthetic': 'minimalist', 'mood': 'minimalist', 'maxPlayers': 30, 'isOfficial': True},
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
    'obby_sky': {'id': 'obby_sky', 'name': 'Sky Obby Clouds', 'aesthetic': 'cutecore', 'mood': 'cotton_candy', 'maxPlayers': 30, 'isOfficial': True, 'isObby': True},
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
            })
        return result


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


def ws_read_frame(conn: socket.socket):
    b1, b2 = recv_exact(conn, 2)
    opcode = b1 & 0x0F
    masked = (b2 & 0x80) != 0
    length = b2 & 0x7F

    if length == 126:
        (length,) = struct.unpack('!H', recv_exact(conn, 2))
    elif length == 127:
        (length,) = struct.unpack('!Q', recv_exact(conn, 8))

    if length > 6 * 1024 * 1024:
        raise ValueError('Frame too large')

    mask_key = recv_exact(conn, 4) if masked else None
    payload = bytearray(recv_exact(conn, length))
    if masked and mask_key:
        for i in range(length):
            payload[i] ^= mask_key[i % 4]

    return opcode, bytes(payload)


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

    def log_message(self, format, *args):
        pass

    def do_GET(self):
        upgrade = self.headers.get('Upgrade', '').lower()
        clean_path = self.path.split('?', 1)[0]
        if upgrade == 'websocket' or clean_path == '/ws':
            if upgrade == 'websocket':
                self._handle_websocket()
                return
            self.send_error(400, 'Expected WebSocket Upgrade')
            return

        if clean_path == '/api/servers':
            body = json.dumps({'servers': get_servers_snapshot()}).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.send_header('Cache-Control', 'no-cache')
            self.end_headers()
            self.wfile.write(body)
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
        self.send_header('Cache-Control', 'no-cache')
        self.end_headers()
        self.wfile.write(data)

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

        default_name = f'Cutie_{client_id[:4].upper()}'
        with houses_lock:
            house = create_default_house(client_id, default_name)
            houses[house['code']] = house

        entry = {
            'conn': conn,
            'send_lock': threading.Lock(),
            'house_code': house['code'],
            'player': {
                'id': client_id,
                'name': default_name,
                'roomId': 'sakura_pond',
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
                if cid != client_id and c['player']['roomId'] == 'sakura_pond'
            ]
            clients[client_id] = entry

        try:
            send_to_client(entry, {
                'type': 'welcome',
                'id': client_id,
                'roomId': 'sakura_pond',
                'serverInfo': public_servers['sakura_pond'],
                'servers': get_servers_snapshot(),
                'myHouse': house,
                'players': existing_players,
            })
            broadcast_all({'type': 'servers_list', 'servers': get_servers_snapshot()})

            while True:
                opcode, payload = ws_read_frame(conn)
                if opcode == 0x8:
                    break
                elif opcode == 0x9:
                    with entry['send_lock']:
                        conn.sendall(ws_encode_pong(payload))
                elif opcode == 0x1:
                    msg = json.loads(payload.decode('utf-8'))
                    self._process_ws_message(client_id, entry, msg)
        except Exception:
            pass
        finally:
            remove_client(client_id)

    def _process_ws_message(self, client_id: str, entry: dict, msg: dict):
        mtype = msg.get('type')
        player = entry['player']
        room_id = player['roomId']

        if mtype == 'hello':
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
