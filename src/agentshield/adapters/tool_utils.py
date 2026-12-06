"""Utilities for inspecting Python callables and generating JSON Schema tool specs."""

from __future__ import annotations

import inspect
from typing import Any, Callable, get_args, get_origin, get_type_hints

from agentshield.core.types import ImpactLevel, SensitivityLevel, ToolSpec, TrustLevel

_PY_TO_JSON_TYPE: dict[Any, str] = {
    str: "string",
    int: "integer",
    float: "number",
    bool: "boolean",
    dict: "object",
    list: "array",
}


def _annotation_to_schema(ann: Any) -> dict[str, Any]:
    origin = get_origin(ann)
    if origin is list:
        args = get_args(ann)
        item_schema = _annotation_to_schema(args[0]) if args else {"type": "string"}
        return {"type": "array", "items": item_schema}
    if origin is dict:
        return {"type": "object"}
    if origin is not None:
        args = [a for a in get_args(ann) if a is not type(None)]
        if args:
            return _annotation_to_schema(args[0])
    return {"type": _PY_TO_JSON_TYPE.get(ann, "string")}


def callable_to_tool_spec(
    fn: Callable[..., Any],
    *,
    name: str | None = None,
    description: str | None = None,
    trust: TrustLevel = TrustLevel.TRUSTED,
    sensitivity: SensitivityLevel = SensitivityLevel.PUBLIC,
    impact: ImpactLevel = ImpactLevel.LOW,
    egress: bool = False,
    mutating: bool = False,
) -> ToolSpec:
    """Build a ToolSpec with JSON Schema parameters from a Python function."""
    sig = inspect.signature(fn)
    try:
        hints = get_type_hints(fn)
    except Exception:
        hints = {}

    properties: dict[str, Any] = {}
    required: list[str] = []
    for param_name, param in sig.parameters.items():
        if param_name in ("self", "cls"):
            continue
        ann = hints.get(param_name, str)
        prop_schema = _annotation_to_schema(ann)
        prop_schema["description"] = f"Parameter '{param_name}'"
        properties[param_name] = prop_schema
        if param.default is inspect.Parameter.empty:
            required.append(param_name)

    schema: dict[str, Any] = {
        "type": "object",
        "properties": properties,
    }
    if required:
        schema["required"] = required

    doc = (description or inspect.getdoc(fn) or f"Execute tool {name or fn.__name__}").strip()
    return ToolSpec(
        name=name or fn.__name__,
        description=doc,
        parameters_schema=schema,
        trust=trust,
        sensitivity=sensitivity,
        impact=impact,
        egress=egress,
        mutating=mutating,
        fn=fn,
    )
