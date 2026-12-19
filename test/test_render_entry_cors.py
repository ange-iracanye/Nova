import asyncio

import backend.render_entry as render_entry


def test_configured_https_origin_is_allowed(monkeypatch):
    monkeypatch.setenv("NOVA_ALLOWED_ORIGINS", "https://nova.example.com")
    assert render_entry._origin_is_allowed("https://nova.example.com")


def test_unconfigured_https_origin_is_rejected(monkeypatch):
    monkeypatch.setenv("NOVA_ALLOWED_ORIGINS", "https://nova.example.com")
    assert not render_entry._origin_is_allowed("https://unrelated.example")


def test_unconfigured_http_origin_is_rejected(monkeypatch):
    monkeypatch.setenv("NOVA_ALLOWED_ORIGINS", "https://nova.example.com")
    assert not render_entry._origin_is_allowed("http://localhost:5173")


def test_public_frontend_origin_remains_allowed(monkeypatch):
    monkeypatch.delenv("NOVA_ALLOWED_ORIGINS", raising=False)
    assert render_entry._origin_is_allowed(render_entry.PUBLIC_FRONTEND_ORIGIN)


def test_untrusted_origin_receives_no_cors_headers(monkeypatch):
    monkeypatch.setenv("NOVA_ALLOWED_ORIGINS", "https://nova.example.com")
    scope = {"headers": [(b"origin", b"https://unrelated.example")]}
    assert render_entry._cors_headers(scope) == []


def test_ready_endpoint_uses_boot_readiness_probe(monkeypatch):
    calls = []
    messages = []

    async def fake_boot_app(scope, receive, send):
        calls.append(scope["path"])
        await send({"type": "http.response.start", "status": 503, "headers": []})
        await send({"type": "http.response.body", "body": b'{"status":"not_ready"}'})

    async def receive():
        return {"type": "http.request", "body": b"", "more_body": False}

    async def send(message):
        messages.append(message)

    monkeypatch.setattr(render_entry, "boot_app", fake_boot_app)
    scope = {
        "type": "http",
        "method": "GET",
        "path": "/ready",
        "raw_path": b"/ready",
        "headers": [],
        "query_string": b"",
        "scheme": "https",
        "server": ("example.test", 443),
        "client": ("127.0.0.1", 1234),
        "http_version": "1.1",
    }

    asyncio.run(render_entry.app(scope, receive, send))

    assert calls == ["/ready"]
    assert messages[0]["status"] == 503
    assert b"not_ready" in messages[1]["body"]
