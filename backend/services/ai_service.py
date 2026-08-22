import os
import google.generativeai as genai
from flask import current_app

# Runtime key storage
_custom_gemini_api_key = None


def set_custom_gemini_key(key):
    global _custom_gemini_api_key
    _custom_gemini_api_key = key


def get_gemini_key(passed_key=None):
    if passed_key and passed_key.strip():
        return passed_key.strip()
    global _custom_gemini_api_key
    if _custom_gemini_api_key and _custom_gemini_api_key.strip():
        return _custom_gemini_api_key.strip()
    env_key = os.getenv('GEMINI_API_KEY', '')
    if env_key and env_key != 'your-gemini-api-key-here':
        return env_key.strip()
    config_key = current_app.config.get('GEMINI_API_KEY', '')
    if config_key and config_key != 'your-gemini-api-key-here':
        return config_key.strip()
    return None


def generate_smart_fallback(prompt, context):
    """
    Intelligent built-in HR rule-based response generator when API key is unavailable or rate-limited.
    """
    prompt_lower = prompt.lower()
    
    if any(w in prompt_lower for w in ['leave', 'holiday', 'vacation', 'time off']):
        return (
            f"Here is your leave summary based on system records:\n\n"
            f"{context}\n\n"
            f"You can request new leaves anytime by navigating to the **Time Off** tab and clicking **NEW**."
        )
    
    if any(w in prompt_lower for w in ['attendance', 'present', 'absent', 'late', 'hours', 'check in', 'check out']):
        return (
            f"Here is your attendance insight:\n\n"
            f"{context}\n\n"
            f"Remember to check in when your workday starts and check out at the end of the day via the **Attendance** tab."
        )

    if any(w in prompt_lower for w in ['salary', 'pay', 'payroll', 'payslip', 'wage', 'bonus', 'deduction']):
        return (
            f"Here is your compensation overview:\n\n"
            f"{context}\n\n"
            f"You can download your official PDF payslip anytime under the **Payroll** tab."
        )

    if any(w in prompt_lower for w in ['policy', 'rule', 'timing', 'working hours']):
        return (
            "**WorkSphere HR Policy Highlights:**\n"
            "- Standard Working Hours: 9:00 AM – 6:00 PM IST (Monday to Friday)\n"
            "- Late Grace Period: 15 minutes\n"
            "- Leave Types: Paid Time Off, Sick Leave, Casual Leave, Earned Leave, Maternity Leave\n"
            "- Payslips are generated at the end of every calendar month."
        )

    return (
        f"**HR Assistant Report:**\n\n"
        f"{context}\n\n"
        f"How else can I assist you with your attendance, leaves, or salary details?"
    )


def get_ai_response(prompt, context="", api_key_override=None):
    """
    Send a prompt to Gemini and return the response text.
    Uses multi-model fallback and graceful smart context answering.
    """
    api_key = get_gemini_key(api_key_override)

    system_prompt = (
        "You are WorkSphere AI, an intelligent, empathetic, and professional HR assistant for the WorkSphere HRMS platform. "
        "Help employees and managers with clear, accurate answers about leave balance, attendance statistics, payroll, "
        "statutory deductions, and company guidelines. Use bullet points and clean formatting.\n\n"
    )

    full_prompt = system_prompt
    if context:
        full_prompt += f"Context HR Data:\n{context}\n\n"
    full_prompt += f"User Question: {prompt}"

    if not api_key:
        # Provide smart fallback grounded in HR database context
        return generate_smart_fallback(prompt, context)

    # Attempt calling Gemini with modern models
    candidate_models = ['gemini-1.5-flash', 'gemini-1.5-flash-8b', 'gemini-1.5-pro', 'gemini-2.0-flash-exp']
    last_error = None

    for model_name in candidate_models:
        try:
            genai.configure(api_key=api_key)
            model = genai.GenerativeModel(model_name)
            response = model.generate_content(full_prompt)
            if response and response.text:
                return response.text
        except Exception as e:
            last_error = str(e)
            continue

    # If all model attempts failed, return smart grounded answer with notice
    return (
        f"{generate_smart_fallback(prompt, context)}\n\n"
        f"*(Note: Gemini live query note: {last_error or 'API key configuration issue'})*"
    )
