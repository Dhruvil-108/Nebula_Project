import asyncio
import sys

# On Windows, SelectorEventLoop is rock-solid for pytest-asyncio
if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

