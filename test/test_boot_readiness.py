from backend import boot


def test_database_probe_uses_shared_ipv4_aware_postgres_connector(monkeypatch):
    calls = []

    class FakeCursor:
        def __enter__(self):
            return self

        def __exit__(self, exc_type, exc, traceback):
            return False

        def execute(self, query):
            calls.append(query)

        def fetchone(self):
            return (1,)

    class FakeConnection:
        def __enter__(self):
            return self

        def __exit__(self, exc_type, exc, traceback):
            return False

        def cursor(self):
            return FakeCursor()

    def fake_connect(database_url, timeout):
        calls.append((database_url, timeout))
        return FakeConnection()

    monkeypatch.setenv("NOVA_DATABASE_URL", "postgresql://user:pass@example.test/nova")
    monkeypatch.setattr("backend.postgres_sessions._connect_postgres", fake_connect)

    assert boot._database_probe() == (True, None)
    assert calls == [
        ("postgresql://user:pass@example.test/nova", 5),
        "SELECT 1",
    ]


def test_database_probe_reports_missing_configuration(monkeypatch):
    monkeypatch.delenv("NOVA_DATABASE_URL", raising=False)
    assert boot._database_probe() == (False, "NOVA_DATABASE_URL is not configured")
