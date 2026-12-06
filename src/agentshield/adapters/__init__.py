"""Tool and framework adapter exports."""

from agentshield.adapters.external import from_langchain_tool, from_mcp_tool, wrap_callable
from agentshield.adapters.tool_utils import callable_to_tool_spec

__all__ = [
    "callable_to_tool_spec",
    "from_langchain_tool",
    "from_mcp_tool",
    "wrap_callable",
]
