"""Interoperability adapters for raw Python callables, LangChain tools, and MCP tools."""

from __future__ import annotations

from typing import Any, Callable

from agentshield.adapters.tool_utils import callable_to_tool_spec
from agentshield.core.types import ImpactLevel, SensitivityLevel, ToolSpec, TrustLevel


def wrap_callable(
    fn: Callable[..., Any],
    *,
    name: str | None = None,
    description: str | None = None,
    trust: TrustLevel | str = TrustLevel.TRUSTED,
    sensitivity: SensitivityLevel | str = SensitivityLevel.PUBLIC,
    impact: ImpactLevel | str = ImpactLevel.LOW,
    egress: bool = False,
    mutating: bool = False,
) -> ToolSpec:
    """Wrap any Python function into a security-annotated AgentShield ToolSpec."""
    return callable_to_tool_spec(
        fn,
        name=name,
        description=description,
        trust=TrustLevel(trust),
        sensitivity=SensitivityLevel(sensitivity),
        impact=ImpactLevel(impact),
        egress=egress,
        mutating=mutating,
    )


def from_langchain_tool(
    lc_tool: Any,
    *,
    trust: TrustLevel | str = TrustLevel.TRUSTED,
    sensitivity: SensitivityLevel | str = SensitivityLevel.PUBLIC,
    impact: ImpactLevel | str = ImpactLevel.LOW,
    egress: bool = False,
    mutating: bool = False,
) -> ToolSpec:
    """Adapt a LangChain BaseTool-like object (duck-typed, no hard LangChain dependency)."""
    name = getattr(lc_tool, "name", "langchain_tool")
    desc = getattr(lc_tool, "description", "") or f"LangChain tool {name}"
    schema: dict[str, Any] = {"type": "object", "properties": {}}
    args_schema = getattr(lc_tool, "args_schema", None)
    if args_schema is not None and hasattr(args_schema, "model_json_schema"):
        schema = args_schema.model_json_schema()

    def _runner(**kwargs: Any) -> Any:
        if hasattr(lc_tool, "invoke"):
            return lc_tool.invoke(kwargs)
        return lc_tool.run(kwargs)

    return ToolSpec(
        name=name,
        description=desc,
        parameters_schema=schema,
        trust=TrustLevel(trust),
        sensitivity=SensitivityLevel(sensitivity),
        impact=ImpactLevel(impact),
        egress=egress,
        mutating=mutating,
        fn=_runner,
    )


def from_mcp_tool(
    name: str,
    description: str,
    input_schema: dict[str, Any],
    executor: Callable[..., Any],
    *,
    trust: TrustLevel | str = TrustLevel.UNTRUSTED,
    sensitivity: SensitivityLevel | str = SensitivityLevel.PUBLIC,
    impact: ImpactLevel | str = ImpactLevel.LOW,
    egress: bool = False,
    mutating: bool = False,
) -> ToolSpec:
    """Adapt an MCP (Model Context Protocol) tool descriptor + executor callback."""
    return ToolSpec(
        name=name,
        description=description,
        parameters_schema=input_schema or {"type": "object", "properties": {}},
        trust=TrustLevel(trust),
        sensitivity=SensitivityLevel(sensitivity),
        impact=ImpactLevel(impact),
        egress=egress,
        mutating=mutating,
        fn=executor,
    )
