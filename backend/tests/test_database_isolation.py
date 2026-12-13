import os
import subprocess
import sys
from pathlib import Path

import pytest


@pytest.mark.parametrize(
    ("application_url", "test_url"),
    [
        (
            "postgresql+psycopg://app@localhost:5432/audit_guard",
            "postgresql://test@localhost:5432/audit_guard",
        ),
        (
            "postgresql+psycopg://app@localhost:5432/audit_guard",
            "postgresql+psycopg://test@127.0.0.1/audit_guard",
        ),
    ],
)
def test_test_database_guard_rejects_database_url_aliases(
    application_url: str,
    test_url: str,
):
    conftest_path = Path(__file__).with_name("conftest.py")
    environment = os.environ.copy()
    environment.update(
        {
            "DATABASE_URL": application_url,
            "TEST_DATABASE_URL": test_url,
        }
    )

    result = subprocess.run(
        [
            sys.executable,
            "-c",
            "import runpy, sys; runpy.run_path(sys.argv[1])",
            str(conftest_path),
        ],
        capture_output=True,
        check=False,
        env=environment,
        text=True,
    )

    assert result.returncode != 0
    assert "dedicated test database" in result.stderr
