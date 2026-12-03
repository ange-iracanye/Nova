from types import SimpleNamespace

from starlette.requests import Request

from backend import api


class RecordingLLM:
    def __init__(self):
        self.calls = []

    def answer(self, **kwargs):
        self.calls.append(kwargs)
        return "Regarde le triangle. Les deux côtés courts forment l'angle droit."


def request_context():
    return Request({"type": "http", "method": "POST", "path": "/chat/explain", "headers": []})


def test_authenticated_explanation_route_uses_llm_without_mutating_chat(monkeypatch):
    llm = RecordingLLM()
    core = SimpleNamespace(tutor=SimpleNamespace(llm=llm))
    monkeypatch.setattr(api, "resolve_user_email", lambda request, email: email)
    monkeypatch.setattr(api, "get_nova", lambda: core)

    result = api.chat_explain(
        api.AvatarExplanationRequest(
            email="student@example.com",
            question="Explique Pythagore.",
            answer="Dans un triangle rectangle, a² + b² = c².",
        ),
        request_context(),
    )

    assert result["success"] is True
    assert "triangle" in result["explanation"]
    assert len(llm.calls) == 1
    assert llm.calls[0]["creativity"] == "low"


def test_demo_explanation_route_uses_the_demo_session_instance(monkeypatch):
    llm = RecordingLLM()
    core = SimpleNamespace(tutor=SimpleNamespace(llm=llm))
    monkeypatch.setattr(api, "get_demo_instance", lambda session_id: core)

    result = api.chat_explain(
        api.AvatarExplanationRequest(
            session_id="demo-session-token",
            question="What is photosynthesis?",
            answer="Plants use light energy to make sugars.",
        ),
        request_context(),
    )

    assert result["success"] is True
    assert "triangle" in result["explanation"]
    assert len(llm.calls) == 1


def test_explanation_route_requires_account_or_demo_session():
    import pytest
    from fastapi import HTTPException

    with pytest.raises(HTTPException) as error:
        api.chat_explain(
            api.AvatarExplanationRequest(answer="A valid answer."),
            request_context(),
        )

    assert error.value.status_code == 401
