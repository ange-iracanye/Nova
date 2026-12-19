from backend.memory_system.memory_manager import MemoryManager


def _manager(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    monkeypatch.setenv("NOVA_ENABLE_SEMANTIC_MEMORY", "false")
    monkeypatch.setenv("NOVA_CONVERSATIONS_FILE", "data/conversations.json")
    return MemoryManager(base_path=tmp_path / "memory")


def test_quality_adapter_normalizes_non_finite_and_malformed_scores(tmp_path, monkeypatch):
    manager = _manager(tmp_path, monkeypatch)

    memory = manager.add_memory(
        "student@example.com",
        "I am learning algebra",
        importance=float("inf"),
        confidence=float("nan"),
    )

    assert memory["importance"] == 0.5
    assert memory["confidence"] == 0.7


def test_quality_search_validates_limit_and_bad_recall_count(tmp_path, monkeypatch):
    manager = _manager(tmp_path, monkeypatch)
    memory = manager.add_memory("student@example.com", "Algebra revision")
    memory["recall_count"] = "broken"
    manager._write(manager.user_file("student@example.com"), {
        **manager.default_memory(),
        "memories": [memory],
    })

    assert manager.search("student@example.com", "algebra", limit="invalid") == []
    assert manager.search("student@example.com", "algebra", limit=-1) == []
    assert len(manager.search("student@example.com", "algebra", limit=1)) == 1


def test_quality_consolidation_repairs_invalid_recall_counters(tmp_path, monkeypatch):
    manager = _manager(tmp_path, monkeypatch)
    first = manager.add_memory("student@example.com", "Reviewed algebra")
    second = dict(first)
    second["id"] = "duplicate-memory"
    second["recall_count"] = "invalid"
    first["recall_count"] = 2
    manager._write(manager.user_file("student@example.com"), {
        **manager.default_memory(),
        "memories": [first, second],
    })

    result = manager.consolidate("student@example.com")

    assert result == {"removed": 1, "remaining": 1}
    stored = manager.load("student@example.com")["memories"]
    assert stored[0]["recall_count"] == 2


def test_quality_context_bounds_invalid_character_limit(tmp_path, monkeypatch):
    manager = _manager(tmp_path, monkeypatch)
    manager.add_memory("student@example.com", "I prefer short algebra explanations", "preference")

    context = manager.build_context(
        "student@example.com",
        "algebra",
        max_characters="invalid",
    )

    assert isinstance(context, str)
    assert len(context) <= 12000

def test_quality_adapter_ignores_non_dictionary_records_and_repairs_metadata(tmp_path, monkeypatch):
    manager = _manager(tmp_path, monkeypatch)
    memory = manager.add_memory("student@example.com", "I prefer concise explanations", "preference")
    memory["metadata"] = "corrupt"
    manager._write(manager.user_file("student@example.com"), {
        **manager.default_memory(),
        "memories": [None, "broken", memory],
    })

    results = manager.search("student@example.com", "concise", limit=1)
    assert len(results) == 1

    repaired = manager.add_memory(
        "student@example.com",
        "I prefer concise explanations",
        "preference",
    )
    assert isinstance(repaired["metadata"], dict)
    assert repaired["metadata"]["memory_version"] == 3


def test_quality_consolidation_skips_non_dictionary_records(tmp_path, monkeypatch):
    manager = _manager(tmp_path, monkeypatch)
    memory = manager.add_memory("student@example.com", "Reviewed algebra")
    manager._write(manager.user_file("student@example.com"), {
        **manager.default_memory(),
        "memories": [None, "broken", memory],
    })

    result = manager.consolidate("student@example.com")

    assert result == {"removed": 0, "remaining": 1}

def test_quality_adapter_persists_lifecycle_metadata(tmp_path, monkeypatch):
    manager = _manager(tmp_path, monkeypatch)

    created = manager.add_memory(
        "student@example.com",
        "I am reviewing algebra",
        "episode",
    )
    stored = manager.load("student@example.com")["memories"][0]

    assert created["id"] == stored["id"]
    assert stored["status"] == "active"
    assert stored["updated_at"]
    assert stored["expires_at"]
    assert stored["metadata"]["memory_version"] == 3

def test_quality_context_never_exceeds_a_small_character_limit(tmp_path, monkeypatch):
    manager = _manager(tmp_path, monkeypatch)
    manager.add_memory("student@example.com", "I prefer short algebra explanations", "preference")

    context = manager.build_context(
        "student@example.com",
        "algebra",
        max_characters=10,
    )

    assert len(context) <= 10
