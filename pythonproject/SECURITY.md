Security checklist and notes

- Do NOT commit secrets (.env) to version control.
- If `.env` was committed, remove it from history with `git rm --cached .env` and rewrite history (use with caution):

  ```bash
  git filter-branch --force --index-filter '\\
    git rm --cached --ignore-unmatch .env\\
  ' --prune-empty --tag-name-filter cat -- --all
  ```

  Or use `git filter-repo` for safer, modern history rewrite.

- Rotate any exposed DB credentials immediately.

- Add `.env` to `.gitignore` (done).

- Dependency audit:
  - Run `pip check` to detect broken installs (we ran this; no broken requirements found).
  - Run `pip list --outdated` to see packages to update (we listed outdated packages).
  - For vulnerability scanning, run `pip-audit`:

    ```bash
    .venv\Scripts\python.exe -m pip install pip-audit
    .venv\Scripts\python.exe -m pip_audit
    ```

- CI: Add dependency scanning in CI (e.g., `pip-audit` or GitHub Dependabot).

- DB credentials rotation
  - Create a new DB user and password for the app.
  - Update `.env` and deployment secrets to the new credentials.
  - Revoke the old credentials.

- Secrets in CI/CD
  - Store DB credentials as GitHub Actions secrets or in your deployment environment, never in the repo.

- Further actions (I can help):
  - Create a GitHub Actions workflow to run tests and `pip-audit`.
  - Create an Alembic data migration (already added) and apply it in your environment.
