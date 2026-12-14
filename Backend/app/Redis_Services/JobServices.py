from app.Redis_Services.redis import redis_client,JOB_STREAM
import uuid
import json

def SubmitJob(data:dict):
    JobId = str(uuid.uuid4())
    data["JobId"]=JobId

    ## Initial Job Status
    redis_client.hset(
        f"job:{JobId}",
        mapping={
            "status": "QUEUED",
            "result": "",
            "error": ""
        }
    )

    ## Added to stream
    redis_client.xadd(
        JOB_STREAM,
        {
            "job_id": JobId,
            "data": json.dumps(data)
        }
    )

    return JobId

def GetJobStatus(JobId: str):

    Job = redis_client.hgetall(f"job:{JobId}")

    if not Job:
        return None

    result = None

    if Job.get("result"):
        result = json.loads(Job["result"])

    return {
        "job_id": JobId,
        "status": Job["status"],
        "result": result,
        "error": Job.get("error")
    }