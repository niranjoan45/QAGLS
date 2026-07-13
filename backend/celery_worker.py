import os
from celery import Celery

# Load Redis broker configuration
redis_url = os.getenv("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery(
    "qagls_tasks",
    broker=redis_url,
    backend=redis_url
)

# Optional configuration settings
celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)

@celery_app.task(name="tasks.trigger_telemetry_harvest")
def trigger_telemetry_harvest(vehicle_id: str):
    """
    Celery background worker task to simulate IoT batch harvests
    """
    print(f"Celery executing telemetry harvest batch for vehicle: {vehicle_id}")
    return {"status": "success", "harvestedPoints": 12}
