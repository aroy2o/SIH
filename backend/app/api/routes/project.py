from fastapi import APIRouter, HTTPException, Body, Depends
from app.models.schemas import RailwayNetworkRequest, TrainSchema, StationSchema, GraphDataResponse, OptimizationResponse
from app.services.graph_service import create_graph_service
from app.services.optimizer_service import optimize_network
from app.services.data_refactor_service import DataRefactorService
from app.core.database import get_database
from app.core.logging import logger
from typing import Dict, Any
import uuid

router = APIRouter(prefix="/project", tags=["Project Management"])

@router.post("/upload", summary="Upload and Seed Project Data")
async def upload_project(
    data: Dict[str, Any] = Body(...),
    db = Depends(get_database)
):
    """
    Uploads raw JSON data, refactors/sanitizes it, seeds it into MongoDB, 
    and returns the project ID.
    """
    try:
        # 1. Refactor Data
        refactored_data = DataRefactorService.refactor_data(data)
        
        # 2. Create Project Document
        project_id = str(uuid.uuid4())
        project_doc = {
            "_id": project_id,
            "name": refactored_data["metadata"].get("corridor_name", "Untitled Project"),
            "data": refactored_data
        }
        
        # 3. Save to MongoDB
        await db["projects"].insert_one(project_doc)
        
        return {"project_id": project_id, "message": "Project created successfully", "data": refactored_data}
        
    except Exception as e:
        logger.error(f"Error creating project: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{project_id}", summary="Get Project Data")
async def get_project(project_id: str, db = Depends(get_database)):
    project = await db["projects"].find_one({"_id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project["data"]

@router.post("/{project_id}/train", summary="Add Train to Project")
async def add_train(
    project_id: str, 
    train: TrainSchema,
    db = Depends(get_database)
):
    # 1. Get Project
    project = await db["projects"].find_one({"_id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # 2. Update Data
    # Convert Pydantic model to dict
    train_dict = train.dict()
    
    # Check if ID exists
    existing_ids = [t["id"] for t in project["data"]["trains"]]
    if train_dict["id"] in existing_ids:
        raise HTTPException(status_code=400, detail="Train ID already exists")
        
    # Add to list
    await db["projects"].update_one(
        {"_id": project_id},
        {"$push": {"data.trains": train_dict}}
    )
    
    # 3. Return Updated Graph
    updated_project = await db["projects"].find_one({"_id": project_id})
    # Convert to Pydantic model for service
    request_data = RailwayNetworkRequest(**updated_project["data"])
    graph_data = await create_graph_service(request_data)
    
    return graph_data

@router.post("/{project_id}/station", summary="Add Station to Project")
async def add_station(
    project_id: str, 
    station: StationSchema,
    db = Depends(get_database)
):
    # 1. Get Project
    project = await db["projects"].find_one({"_id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # 2. Update Data
    station_dict = station.dict()
    
    # Check if ID exists
    existing_ids = [s["id"] for s in project["data"]["stations"]]
    if station_dict["id"] in existing_ids:
        raise HTTPException(status_code=400, detail="Station ID already exists")
        
    # Add to list and Sort
    # MongoDB push can sort, but let's do it in two steps or pull/push
    # Simple approach: push then sort in application logic next time? 
    # Better: Read, modify, save.
    
    stations = project["data"]["stations"]
    stations.append(station_dict)
    stations.sort(key=lambda x: x["distance_km"])
    
    await db["projects"].update_one(
        {"_id": project_id},
        {"$set": {"data.stations": stations}}
    )
    
    # 3. Return Updated Graph
    updated_project = await db["projects"].find_one({"_id": project_id})
    request_data = RailwayNetworkRequest(**updated_project["data"])
    graph_data = await create_graph_service(request_data)
    
    return graph_data

@router.patch("/{project_id}/station/{station_id}", summary="Update Station in Project")
async def update_station(
    project_id: str,
    station_id: str,
    updates: Dict[str, Any] = Body(...),
    db = Depends(get_database)
):
    # 1. Get Project
    project = await db["projects"].find_one({"_id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    # 2. Find and Update Station
    stations = project["data"]["stations"]
    station_found = False
    for s in stations:
        if s["id"] == station_id:
            s.update(updates)
            station_found = True
            break
            
    if not station_found:
        raise HTTPException(status_code=404, detail="Station not found")
        
    # 3. Save
    await db["projects"].update_one(
        {"_id": project_id},
        {"$set": {"data.stations": stations}}
    )
    
    # 4. Return Updated Graph
    updated_project = await db["projects"].find_one({"_id": project_id})
    request_data = RailwayNetworkRequest(**updated_project["data"])
    graph_data = await create_graph_service(request_data)
    
    return graph_data

@router.get("/{project_id}/optimize", summary="Optimize Project")
async def optimize_project(project_id: str, db = Depends(get_database)):
    project = await db["projects"].find_one({"_id": project_id})
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    request_data = RailwayNetworkRequest(**project["data"])
    recommendations = await optimize_network(request_data)
    
    return OptimizationResponse(recommendations=recommendations)
