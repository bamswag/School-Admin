import os
import sys
import django
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.local")
django.setup()
from django.db import connection
from apps.students.models import StudentRecord
print(f"OLD_APP_READY pid={os.getpid()} dbpid={connection.cursor().connection.connection.info.backend_pid} rows={StudentRecord.objects.count()}", flush=True)
for line in sys.stdin:
    try:
        print(f"OLD_APP_QUERY rows={StudentRecord.objects.count()}", flush=True)
    except Exception as error:
        print(f"OLD_APP_DENIED {type(error).__name__}", flush=True)
