import redis

redis_client = redis.Redis(
    host="localhost",
    port=6379,
    db=0,
    decode_responses=True
)

JOB_STREAM = "finmod:jobs" # where submitted jobs are stored.
JOB_GROUP = "fem_workers" #the consumer group responsible for processing jobs.
