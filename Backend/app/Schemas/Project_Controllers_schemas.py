from pydantic import BaseModel
from uuid import UUID


class createReq(BaseModel):
    userID: UUID
    ProjectName: str
    serviceID: int


class renameReq(BaseModel):
    userID: UUID
    projectID: UUID
    ProjectName: str