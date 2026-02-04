# backend/main.py
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
import os
import uuid
import shutil
import zipfile

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
OUTPUT_DIR = os.path.join(BASE_DIR, "outputs")

# Ensure folders exist
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(OUTPUT_DIR, exist_ok=True)

SUPPORTED_FORMATS = {
    "jpg": "JPEG",
    "jpeg": "JPEG",
    "png": "PNG",
    "webp": "WEBP",
    "bmp": "BMP",
    "tiff": "TIFF",
    "avif": "AVIF",
    "gif" : "GIF",  
    }

# Convert a single image
def convert_image(input_path: str, output_format: str) -> str:
    with Image.open(input_path) as image:
        if output_format in ["JPEG", "PNG", "WEBP", "BMP", "TIFF", "AVIF"]:
            image = image.convert("RGB")
        output_name = f"{uuid.uuid4()}.{output_format}"
        output_path = os.path.join(OUTPUT_DIR, output_name)
        image.save(output_path, format=output_format.upper())
    return output_path

# Single image conversion
@app.post("/convert-single")
async def convert_single(image: UploadFile = File(...), format: str = Form(...)):
    format = format.lower()
    if format not in SUPPORTED_FORMATS:
        return JSONResponse(status_code=400, content={"error": "Unsupported format"})
    try:
        temp_path = os.path.join(UPLOAD_DIR, f"{uuid.uuid4()}_{image.filename}")
        with open(temp_path, "wb") as f:
            shutil.copyfileobj(image.file, f)
        converted_path = convert_image(temp_path, format)
        os.remove(temp_path)
        return FileResponse(
            converted_path,
            filename=f"converted_{image.filename}.{format}",
            media_type="application/octet-stream",
        )
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})

# Convert multiple images into a ZIP
@app.post("/convert-zip")
async def convert_zip(images: list[UploadFile] = File(...), format: str = Form(...)):
    format = format.lower()
    if format not in SUPPORTED_FORMATS:
        return JSONResponse(status_code=400, content={"error": "Unsupported format"})
    zip_name = f"{uuid.uuid4()}.zip"
    zip_path = os.path.join(OUTPUT_DIR, zip_name)
    try:
        with zipfile.ZipFile(zip_path, "w") as zipf:
            for image in images:
                temp_path = os.path.join(UPLOAD_DIR, f"{uuid.uuid4()}_{image.filename}")
                with open(temp_path, "wb") as f:
                    shutil.copyfileobj(image.file, f)
                converted_path = convert_image(temp_path, format)
                zipf.write(converted_path, arcname=f"converted-{image.filename}.{format}")
                os.remove(temp_path)
                os.remove(converted_path)
        return FileResponse(zip_path, filename="converted-images.zip", media_type="application/zip")
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": str(e)})
