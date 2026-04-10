import PIL
from fastapi import FastAPI , UploadFile ,Request
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.templating import Jinja2Templates
from fastapi.staticfiles import StaticFiles
import requests
import uvicorn
from PIL import Image
import io
import google.generativeai as genai
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import HumanMessage
import base64
from fastapi.middleware.cors import CORSMiddleware


app = FastAPI()
app.mount("/static",StaticFiles(directory="static"),name="static")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


templates = Jinja2Templates(directory="templates")
# @app.get("/")
# def HomePage(request:Request):
#     return templates.TemplateResponse(request,"dashboard.html")

@app.get("/")
def HomePage(request:Request):
    return templates.TemplateResponse(request,"index.html")

@app.post("/audio_model")
async def AudioModel(file : UploadFile):
    url = "https://limier-unwillingly-debera.ngrok-free.dev/meeting-extractor"
    file_bytes = await file.read() # Send as multipart/form-data 
    # if (file_bytes):
    #     print("Creating  File bytes ")
    #     print(file_bytes)
    response = requests.post( url, files={"file": (file.filename, file_bytes, file.content_type)} ) 
    print("RESPONSE FROM BACKEND MODEL")
    print(response)
    answer =response.json()
    print(response.json())
    print(answer['result'])
    # return {"status_code": response.status_code, "response_text": response.text}
    return answer['result']




@app.post("/legacy-content")
async def Legacy(
    file: UploadFile = File(...), 
    text: str = Form(...) 
):
    url = "https://limier-unwillingly-debera.ngrok-free.dev/legacy-content"
    
    try:
        # Read file into memory
        file_bytes = await file.read()
        
        # Prepare the multipart/form-data
        # It's better to explicitly define the files and data separately
        files = {
            "file": (file.filename, file_bytes, file.content_type)
        }
        data = {
            "text": text
        }

        # Use a timeout because Kaggle/NGROK can sometimes be slow to wake up
        response = requests.post(url, files=files, data=data, timeout=60)
        
        if response.status_code != 200:
            return {"error": f"Kaggle Error: {response.text}", "status": response.status_code}

        return response.json()

    except Exception as e:
        print(f"PROXY ERROR: {str(e)}")
        return {"error": str(e)}
    



model= ChatGoogleGenerativeAI(
    model="gemini-2.5-flash", 
    google_api_key="AIzaSyC5bdYy9YTEeto8fROP7yXmDUCOqC52BmY",
    temperature=0,
)


@app.post("/digitize-math")
async def digitize_math(file: UploadFile = File(...)):

    contents = await file.read()

    # image → base64
    base64_image = base64.b64encode(contents).decode("utf-8")

    prompt = """
    This image contains mathematical equations.
    Convert them into clear text.
    Use LaTeX if formulas exist.
    Only return the converted text.
    """

    message = HumanMessage(
        content=[
            {"type": "text", "text": prompt},
            {
                "type": "image_url",
                "image_url": f"data:image/jpeg;base64,{base64_image}"
            }
        ]
    )

    response = model.invoke([message])

    return {"text": response.content}


@app.post("/video-indexer")
async def video_indexer_proxy(file: UploadFile = File(...)):
    # Your NGROK URL
    target_url = "https://limier-unwillingly-debera.ngrok-free.dev/video-indexer"
    
    try:
        # Read the file from the browser
        file_bytes = await file.read()
        
        # Prepare the multipart/form-data request
        files = {
            "file": (file.filename, file_bytes, file.content_type)
        }
        
        # Forward to Kaggle (Added a long timeout since video processing is slow)
        print(f"Forwarding {file.filename} to Kaggle AI...")
        response = requests.post(target_url, files=files, timeout=300) 
        
        if response.status_code != 200:
            raise HTTPException(status_code=response.status_code, detail=response.text)

        # Send the JSON back to the browser
        return response.json()

    except requests.exceptions.Timeout:
        return {"error": "The AI model took too long to respond. Please try a shorter video."}
    except Exception as e:
        print(f"Proxy Error: {str(e)}")
        return {"error": str(e)}

if __name__  =="__main__":
    uvicorn.run("main:app",host="127.0.0.1",port=9000,reload=True)
