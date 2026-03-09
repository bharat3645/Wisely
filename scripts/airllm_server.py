#!/usr/bin/env python3
"""
AirLLM Server for Wisely
Run 70B models on 4GB VRAM using layer-by-layer inference

Usage:
    python airllm_server.py --model "meta-llama/Llama-2-70b-hf" --port 8765

Requirements:
    pip install airllm flask transformers torch
"""

import argparse
import logging
from flask import Flask, request, jsonify
import sys

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
model = None
tokenizer = None

def load_model(model_name: str, compression: str = "4bit"):
    """Load model using AirLLM for minimal VRAM usage"""
    global model, tokenizer
    
    try:
        from airllm import AutoModel
        
        logger.info(f"Loading model: {model_name} with {compression} compression")
        model = AutoModel.from_pretrained(
            model_name,
            compression=compression  # '4bit' or '8bit'
        )
        tokenizer = model.tokenizer
        logger.info("Model loaded successfully!")
        return True
    except ImportError:
        logger.error("AirLLM not installed. Run: pip install airllm")
        return False
    except Exception as e:
        logger.error(f"Failed to load model: {e}")
        return False

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        "status": "ok",
        "model_loaded": model is not None
    })

@app.route('/generate', methods=['POST'])
def generate():
    """Generate text from prompt"""
    global model, tokenizer
    
    if model is None:
        return jsonify({"error": "Model not loaded"}), 503
    
    data = request.json
    prompt = data.get('prompt', '')
    max_new_tokens = data.get('max_new_tokens', 100)
    temperature = data.get('temperature', 0.7)
    
    if not prompt:
        return jsonify({"error": "No prompt provided"}), 400
    
    try:
        # Tokenize input
        input_tokens = tokenizer(
            [prompt],
            return_tensors="pt",
            truncation=True,
            max_length=512,
            padding=False
        )
        
        # Generate
        import torch
        with torch.no_grad():
            generation_output = model.generate(
                input_tokens['input_ids'].cuda() if torch.cuda.is_available() else input_tokens['input_ids'],
                max_new_tokens=max_new_tokens,
                use_cache=True,
                return_dict_in_generate=True,
                temperature=temperature
            )
        
        # Decode output
        output_text = tokenizer.decode(
            generation_output.sequences[0],
            skip_special_tokens=True
        )
        
        # Remove input prompt from output
        if output_text.startswith(prompt):
            output_text = output_text[len(prompt):].strip()
        
        return jsonify({
            "text": output_text,
            "input_tokens": len(input_tokens['input_ids'][0]),
            "output_tokens": len(generation_output.sequences[0])
        })
        
    except Exception as e:
        logger.error(f"Generation error: {e}")
        return jsonify({"error": str(e)}), 500

@app.route('/models', methods=['GET'])
def list_models():
    """List recommended models for different VRAM sizes"""
    return jsonify({
        "recommended": {
            "4gb_vram": [
                "meta-llama/Llama-2-70b-hf",  # Yes, 70B on 4GB!
                "Qwen/Qwen2.5-32B",
                "deepseek-ai/deepseek-coder-33b-base"
            ],
            "8gb_vram": [
                "meta-llama/Llama-3.1-405B",  # Even 405B works!
                "meta-llama/Llama-2-70b-hf",
                "Qwen/Qwen2.5-72B"
            ],
            "16gb_vram": [
                "meta-llama/Llama-3.1-405B",
                "Qwen/Qwen2.5-72B"
            ]
        },
        "note": "AirLLM uses layer-by-layer inference to run large models on minimal VRAM"
    })

@app.route('/info', methods=['GET'])
def info():
    """Get current model info"""
    import torch
    
    return jsonify({
        "model_loaded": model is not None,
        "cuda_available": torch.cuda.is_available(),
        "cuda_device": torch.cuda.get_device_name(0) if torch.cuda.is_available() else None,
        "vram_total_mb": torch.cuda.get_device_properties(0).total_memory // (1024*1024) if torch.cuda.is_available() else 0,
        "vram_allocated_mb": torch.cuda.memory_allocated(0) // (1024*1024) if torch.cuda.is_available() else 0
    })

def main():
    parser = argparse.ArgumentParser(description="AirLLM Server for Wisely")
    parser.add_argument("--model", type=str, default="meta-llama/Llama-2-7b-hf",
                       help="HuggingFace model ID")
    parser.add_argument("--compression", type=str, default="4bit",
                       choices=["4bit", "8bit", "none"],
                       help="Quantization level")
    parser.add_argument("--port", type=int, default=8765,
                       help="Server port")
    parser.add_argument("--host", type=str, default="127.0.0.1",
                       help="Server host")
    
    args = parser.parse_args()
    
    # Load model
    if not load_model(args.model, args.compression):
        logger.error("Failed to load model, exiting")
        sys.exit(1)
    
    # Start server
    logger.info(f"Starting AirLLM server on {args.host}:{args.port}")
    app.run(host=args.host, port=args.port, debug=False)

if __name__ == "__main__":
    main()
