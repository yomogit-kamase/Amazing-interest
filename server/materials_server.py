"""Local preview + registration/download API. PDFs and registrations stay outside lp/."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / 'lp/v3'
PRIVATE = Path(os.environ.get('ADVIOLA_MATERIALS_DIR', str(ROOT / 'output/pdf')))
DATA = Path(os.environ.get('ADVIOLA_DATA_DIR', str(ROOT / '.local/materials')))
DOCUMENTS = {'video': 'company-promotion.pdf', 'management': 'company-checkup.pdf'}
ALLOWED = set(os.environ.get('ADVIOLA_ALLOWED_ORIGINS',
    'http://localhost:8766,http://127.0.0.1:8766,https://yomogit-kamase.github.io').split(','))


def database():
    DATA.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(DATA / 'registrations.sqlite3')
    db.execute('CREATE TABLE IF NOT EXISTS registrations (id INTEGER PRIMARY KEY, company TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, material TEXT NOT NULL, consent_version TEXT NOT NULL, created_at INTEGER NOT NULL, token_hash TEXT UNIQUE NOT NULL, expires_at INTEGER NOT NULL)')
    return db


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PUBLIC), **kwargs)

    def log_message(self, fmt, *args):
        # Download tokens and personal information must not appear in logs.
        print(f'{self.command} {urlparse(self.path).path.split("/downloads/")[0]} {self.client_address[0]}')

    def end_headers(self):
        origin = self.headers.get('Origin')
        if origin in ALLOWED:
            self.send_header('Access-Control-Allow-Origin', origin)
            self.send_header('Vary', 'Origin')
        self.send_header('X-Content-Type-Options', 'nosniff')
        if self.path.startswith('/api/'):
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Robots-Tag', 'noindex, nofollow, noarchive')
            self.send_header('Referrer-Policy', 'no-referrer')
        super().end_headers()

    def response(self, code, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        if self.headers.get('Origin') not in ALLOWED:
            return self.response(403, {'error': 'アクセス元を確認してください。'})
        self.send_response(204)
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_POST(self):
        if self.path != '/api/material-registrations':
            return self.response(404, {'error': 'ページが見つかりません。'})
        if self.headers.get('Origin') and self.headers['Origin'] not in ALLOWED:
            return self.response(403, {'error': 'アクセス元を確認してください。'})
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 8192:
                raise ValueError()
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError()
            company, name, email, material = (str(data.get(x, '')).strip() for x in ('company','name','email','material'))
            if not company or len(company)>150 or not name or len(name)>100 or len(email)>254 or not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', email) or material not in DOCUMENTS or data.get('consent') is not True:
                raise ValueError()
        except (ValueError, TypeError, json.JSONDecodeError):
            return self.response(400, {'error': '必須項目とメールアドレス、同意内容をご確認ください。'})
        if not (PRIVATE / DOCUMENTS[material]).is_file():
            return self.response(503, {'error': '資料の準備中です。しばらくしてからお試しください。'})
        now = int(time.time())
        # A short lived in-memory limit prevents accidental repeated submissions.
        requests = self.server.recent.setdefault(self.client_address[0], [])
        requests[:] = [t for t in requests if t > now-60]
        if len(requests) >= 10:
            return self.response(429, {'error': 'しばらく時間をおいてお試しください。'})
        requests.append(now)
        token = secrets.token_urlsafe(32)
        with database() as db:
            db.execute('INSERT INTO registrations (company,name,email,material,consent_version,created_at,token_hash,expires_at) VALUES (?,?,?,?,?,?,?,?)',
                (company,name,email,material,'materials-v1',now,hashlib.sha256(token.encode()).hexdigest(),now+900))
        return self.response(201, {'download_path': '/api/downloads/'+token, 'expires_in': 900})

    def do_GET(self):
        path = urlparse(self.path).path
        if path == '/api/health':
            return self.response(200, {'ready': all((PRIVATE/f).is_file() for f in DOCUMENTS.values())})
        if path.startswith('/api/downloads/'):
            token = path.removeprefix('/api/downloads/')
            with database() as db:
                found = db.execute('SELECT material FROM registrations WHERE token_hash=? AND expires_at>?',
                    (hashlib.sha256(token.encode()).hexdigest(),int(time.time()))).fetchone()
            if not found:
                return self.response(403, {'error': 'リンクの有効期限が切れています。再度ご登録ください。'})
            target = PRIVATE / DOCUMENTS[found[0]]
            if not target.is_file():
                return self.response(404, {'error':'資料が見つかりません。'})
            body=target.read_bytes()
            self.send_response(200)
            self.send_header('Content-Type','application/pdf')
            self.send_header('Content-Disposition','attachment; filename="'+target.name+'"')
            self.send_header('Content-Length',str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path.startswith('/api/'):
            return self.response(404, {'error':'ページが見つかりません。'})
        # Static files are limited to the LP. Private files cannot be traversed or listed.
        target = Path(self.translate_path(self.path)).resolve()
        if not target.is_relative_to(PUBLIC.resolve()) or (target.is_dir() and not (target/'index.html').is_file()):
            return self.send_error(404)
        super().do_GET()


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--port',type=int,default=8766)
    parser.add_argument('--bind',default='127.0.0.1')
    args=parser.parse_args()
    database().close()
    server=ThreadingHTTPServer((args.bind,args.port),Handler)
    server.recent={}
    print(f'ADVIOLA preview: http://{args.bind}:{args.port}/')
    server.serve_forever()
