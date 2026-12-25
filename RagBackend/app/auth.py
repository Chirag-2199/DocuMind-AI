"""Local guest-mode auth; this build has no remote accounts."""
from typing import Optional
def get_current_user_id() -> Optional[str]:
    return None
