import pandas as pd
import io

def parse_students_csv(file_bytes: bytes):
    try:
        df = pd.read_csv(io.BytesIO(file_bytes))
        # Handle basic conversions if needed
        return df.to_dict(orient="records")
    except Exception as e:
        print(f"Error parsing students: {e}")
        return []

def parse_coordination_csv(file_bytes: bytes):
    try:
        df = pd.read_csv(io.BytesIO(file_bytes))
        return df.to_dict(orient="records")
    except Exception as e:
        print(f"Error parsing coordination: {e}")
        return []
