# Synthetic 002.10-M database rehearsal

Run only on a new disposable PostgreSQL 17 instance. These commands use fictional
records and deliberately public test-only passwords and a test-only encryption
key. The database must have no other users or data. The test changes roles,
revokes database access, terminates sessions, and creates databases.

The rehearsal uses backend revision `2e1ff73` as the old reader/writer and
`06cebd5` as the new backend. The backend at `504cf2e` is identical to the
latter. Run from the repository root with its existing Python environment.

```sh
set -e
taskdir=$(mktemp -d /private/tmp/schooladmin-210m.XXXXXXXX)
mkdir "$taskdir/old" "$taskdir/new"
git archive 2e1ff73 backend | tar -xf - -C "$taskdir/old"
git archive 06cebd5 backend | tar -xf - -C "$taskdir/new"
git diff --exit-code 06cebd5 504cf2e -- backend
docker run -d --rm --name schooladmin-210m-example -p 127.0.0.1:62681:5432 \
  -e POSTGRES_DB=schooladmin_review -e POSTGRES_USER=reviewer \
  -e POSTGRES_PASSWORD=disposable-210m-fence-only postgres:17-alpine
trap 'docker stop schooladmin-210m-example >/dev/null 2>&1 || true' EXIT
for attempt in $(seq 1 30); do
  if pg_isready -h 127.0.0.1 -p 62681 -U reviewer -d schooladmin_review; then break; fi
  sleep 1
done
pg_isready -h 127.0.0.1 -p 62681 -U reviewer -d schooladmin_review
export POSTGRES_DB=schooladmin_review POSTGRES_USER=reviewer
export POSTGRES_PASSWORD=disposable-210m-fence-only POSTGRES_HOST=127.0.0.1 POSTGRES_PORT=62681
export PGHOST=127.0.0.1 PGPORT=62681 PGUSER=reviewer
export STUDENT_AUDIT_KEYRING='{"active":"review","keys":{"review":"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="}}'
export PGPASSWORD=disposable-210m-fence-only
py="$PWD/.venv/bin/python"
scripts="$PWD/scripts/verification/210m"
export taskdir py scripts
(cd "$taskdir/old/backend" && "$py" manage.py migrate --noinput)
(cd "$taskdir/old/backend" && "$py" manage.py shell < "$scripts/seed_old.py")
psql -X -v ON_ERROR_STOP=1 -d schooladmin_review -c "
CREATE ROLE synthetic_old LOGIN PASSWORD 'synthetic-old-only';
CREATE ROLE synthetic_new LOGIN PASSWORD 'synthetic-new-only';
GRANT CONNECT ON DATABASE schooladmin_review TO synthetic_old, synthetic_new;
GRANT USAGE ON SCHEMA public TO synthetic_old, synthetic_new;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO synthetic_old;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO synthetic_old;"
```

In a separate terminal, copy the exported connection variables and the values
of `taskdir`, `py`, and `scripts` from the first terminal, then run the old
process. Keep it open after observing `OLD_APP_READY`.

```sh
POSTGRES_USER=synthetic_old POSTGRES_PASSWORD=synthetic-old-only \
PYTHONPATH="$taskdir/old/backend" "$py" "$scripts/old_live.py"
```

From the first terminal revoke and terminate the old login. Enter any line into
the old process and observe `OLD_APP_DENIED`, then close it with EOF.

```sh
psql -X -v ON_ERROR_STOP=1 -d schooladmin_review -c "
REVOKE CONNECT ON DATABASE schooladmin_review FROM PUBLIC, synthetic_old;
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM synthetic_old;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM synthetic_old;
SELECT pg_terminate_backend(pid) FROM pg_stat_activity
WHERE usename = 'synthetic_old' AND datname = 'schooladmin_review';"
POSTGRES_USER=synthetic_old POSTGRES_PASSWORD=synthetic-old-only \
PYTHONPATH="$taskdir/old/backend" "$py" "$scripts/old_bypass.py"
(cd "$taskdir/new/backend" && "$py" manage.py migrate --noinput)
(cd "$taskdir/new/backend" && "$py" manage.py shell < "$scripts/upgrade_verify.py")
POSTGRES_USER=synthetic_old POSTGRES_PASSWORD=synthetic-old-only \
PYTHONPATH="$taskdir/old/backend" "$py" "$scripts/old_bypass.py"
psql -X -v ON_ERROR_STOP=1 -d schooladmin_review -c "
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO synthetic_new;
REVOKE ALL ON students_auditevent, students_audithistoryread FROM synthetic_new;
GRANT SELECT, INSERT ON students_auditevent, students_audithistoryread TO synthetic_new;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO synthetic_new;"
(cd "$taskdir/new/backend" && POSTGRES_USER=synthetic_new POSTGRES_PASSWORD=synthetic-new-only \
  "$py" manage.py shell < "$scripts/new_runtime.py")
```

The three old bypass probes must each report `OLD_BYPASS_DENIED` before and
after migration. They demonstrate connection denial, not the individual SQL
semantics of an already authorized old writer. The migration administrator is
distinct from both application roles.

Back up after the new role creates and deletes a synthetic student. Fence the
old role on the recovered database before opening it to application traffic.

```sh
pg_dump -Fc -d schooladmin_review -f "$taskdir/fenced.dump"
openssl enc -aes-256-cbc -pbkdf2 -salt -in "$taskdir/fenced.dump" \
  -out "$taskdir/fenced.dump.enc" -pass pass:synthetic-210m-only
openssl enc -d -aes-256-cbc -pbkdf2 -in "$taskdir/fenced.dump.enc" \
  -out "$taskdir/fenced-restored.dump" -pass pass:synthetic-210m-only
createdb schooladmin_fenced_recovery
psql -X -v ON_ERROR_STOP=1 -d schooladmin_fenced_recovery -c "
REVOKE CONNECT ON DATABASE schooladmin_fenced_recovery FROM PUBLIC, synthetic_old;
GRANT CONNECT ON DATABASE schooladmin_fenced_recovery TO synthetic_new;"
pg_restore --exit-on-error -d schooladmin_fenced_recovery "$taskdir/fenced-restored.dump"
POSTGRES_DB=schooladmin_fenced_recovery POSTGRES_USER=synthetic_old \
  POSTGRES_PASSWORD=synthetic-old-only PYTHONPATH="$taskdir/old/backend" "$py" "$scripts/old_bypass.py"
(cd "$taskdir/new/backend" && POSTGRES_DB=schooladmin_fenced_recovery \
  POSTGRES_USER=synthetic_new POSTGRES_PASSWORD=synthetic-new-only \
  "$py" manage.py shell < "$scripts/new_recovery.py")
docker stop schooladmin-210m-example
```

The container is removed by Docker on stop; the shell exit trap also stops it
if a command fails. If a terminal is forcibly terminated, check for the named
container and stop it explicitly. The temporary directory remains for
inspection and contains synthetic plaintext and encrypted dumps. This local
test does not establish production ingress draining, deployment credential
inventory, off-host backups, authenticated backup encryption, key custody,
failover automation, measured RTO/RPO, or legal-hold operation. Database owners
and superusers can bypass the role fence. The scripts do not reverse a migration.
