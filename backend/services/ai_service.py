import google.generativeai as genai
from flask import current_app


def get_ai_response(prompt, context=""):
    """
    Send a prompt to Gemini and return the response text.
    Context can include HR data summaries for grounded answers.
    """
    api_key = current_app.config.get('GEMINI_API_KEY', '')
    if not api_key:
        return "AI service is not configured. Please set GEMINI_API_KEY in your environment."

    genai.configure(api_key=api_key)
    model = genai.GenerativeModel('gemini-1.5-flash')

    system_prompt = (
        "You are Dayflow AI, a helpful HR assistant for the Dayflow Human Resource Management System. "
        "You help employees and HR managers with questions about leave policies, attendance, payroll, "
        "company policies, and general HR inquiries. Be professional, concise, and helpful. "
        "If provided with context data, use it to give accurate, data-driven answers.\n\n"
    )

    full_prompt = system_prompt
    if context:
        full_prompt += f"Context Data:\n{context}\n\n"
    full_prompt += f"User Question: {prompt}"

    try:
        response = model.generate_content(full_prompt)
        return response.text
    except Exception as e:
        return f"Sorry, I encountered an error processing your request: {str(e)}"
