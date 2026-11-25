from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class Ingestion(BaseModel):
    model_config = ConfigDict(extra="forbid")
    schema_version: Literal[1]
    workflow_id: Literal["WF-01", "WF-02", "WF-04", "WF-05"]
    external_id: str = Field(min_length=1, max_length=255)
    n8n_execution_id: str = Field(min_length=1, max_length=100)
    source: Literal["gmail", "announcement", "briefing", "workspace"]
    fixture: bool
    subject: str = Field(min_length=1, max_length=300)
    sender: str = Field(max_length=320)
    text: str = Field(min_length=1, max_length=20000)


class WorkspaceIngestion(Ingestion):
    """A student-created workspace item, routed through the same durable queue."""

    workflow_id: Literal["WF-05"]
    source: Literal["workspace"]


class Finding(BaseModel):
    model_config = ConfigDict(extra="forbid")
    summary: str = Field(min_length=1, max_length=2000)
    category: Literal["academic", "administrative", "general", "briefing"]
    priority: Literal["low", "normal", "high"]
    suggested_action: str = Field(min_length=1, max_length=1000)
    deadline: str | None = Field(description="ISO date only if explicitly present; otherwise null")


class Login(BaseModel):
    password: str = Field(min_length=1, max_length=512)


class Decision(BaseModel):
    decision: Literal["approve", "reject"]


class CreateTask(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    client_id: str | None = Field(default=None, min_length=1, max_length=100)


class AnalysisView(BaseModel):
    summary: str
    category: str
    priority: str
    suggested_action: str
    deadline: str | None = None
    agent: str
    provenance: str


class TaskView(BaseModel):
    id: str
    title: str
    source: str
    state: str
    agent: str
    created_at: str
    updated_at: str
    analysis: AnalysisView | None = None


class HistoryItem(BaseModel):
    id: int
    type: str
    state: str | None = None
    created_at: str


class JobView(BaseModel):
    status: str
    attempts: int
    last_error: str | None = None


class TaskDetailView(TaskView):
    history: list[HistoryItem] = Field(default_factory=list)
    job: JobView | None = None


class IngestResult(BaseModel):
    task_id: str
    state: str
    duplicate: bool


class AuthView(BaseModel):
    owner_id: str
    ai_mode: str


class AgentView(BaseModel):
    id: str
    name: str
    role: str
    enabled: bool
