from backend import boot


def test_boot_cors_allows_the_exact_public_frontend(monkeypatch):
    monkeypatch.delenv("NOVA_ALLOWED_ORIGINS", raising=False)

    assert boot._origin_allowed(boot.PUBLIC_FRONTEND_ORIGIN)


def test_boot_cors_allows_explicitly_configured_origin(monkeypatch):
    monkeypatch.setenv("NOVA_ALLOWED_ORIGINS", "https://nova.example.com/")

    assert boot._origin_allowed("https://nova.example.com")


def test_boot_cors_rejects_unconfigured_render_subdomains(monkeypatch):
    monkeypatch.delenv("NOVA_ALLOWED_ORIGINS", raising=False)

    assert not boot._origin_allowed("https://nova-frontend-evil.onrender.com")
    assert not boot._origin_allowed("https://nova-frontend-preview.onrender.com")


def test_boot_cors_rejects_arbitrary_https_origins(monkeypatch):
    monkeypatch.setenv("NOVA_ALLOWED_ORIGINS", "https://nova.example.com")

    assert not boot._origin_allowed("https://attacker.example")

def test_boot_cors_does_not_reflect_untrusted_origin(monkeypatch):
    monkeypatch.delenv("NOVA_ALLOWED_ORIGINS", raising=False)
    scope = {
        "headers": [
            (b"origin", b"https://nova-frontend-evil.onrender.com"),
        ]
    }

    assert boot._cors_headers(scope) == []


def test_boot_cors_reflects_only_the_exact_public_origin(monkeypatch):
    monkeypatch.delenv("NOVA_ALLOWED_ORIGINS", raising=False)
    scope = {
        "headers": [
            (b"origin", boot.PUBLIC_FRONTEND_ORIGIN.encode("ascii")),
        ]
    }

    headers = dict(boot._cors_headers(scope))
    assert headers[b"access-control-allow-origin"] == boot.PUBLIC_FRONTEND_ORIGIN.encode("ascii")
    assert headers[b"access-control-allow-credentials"] == b"true"
