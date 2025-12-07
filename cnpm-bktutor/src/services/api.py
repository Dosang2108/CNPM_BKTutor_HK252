from flask import Flask, jsonify, request, Response, make_response, redirect, url_for, send_file
from flask_cors import CORS
import csv, uuid
import json
import requests
from datetime import datetime, timedelta
import os
import re
from werkzeug.utils import secure_filename
import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import xml.etree.ElementTree as ET

app = Flask(__name__)
CORS(app, supports_credentials=True, origins=["http://localhost:5173"])

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('api.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# Email configuration (can be moved to environment variables)
EMAIL_ENABLED = os.getenv('EMAIL_ENABLED', 'false').lower() == 'true'
EMAIL_HOST = os.getenv('EMAIL_HOST', 'smtp.gmail.com')
EMAIL_PORT = int(os.getenv('EMAIL_PORT', '587'))
EMAIL_USER = os.getenv('EMAIL_USER', '')
EMAIL_PASSWORD = os.getenv('EMAIL_PASSWORD', '')
EMAIL_FROM = os.getenv('EMAIL_FROM', EMAIL_USER)

# Configuration for file uploads
# Use absolute path to avoid issues
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, 'uploads')
ALLOWED_EXTENSIONS = {'pdf', 'doc', 'docx', 'ppt', 'pptx', 'txt', 'zip'}
MAX_FILE_SIZE = 16 * 1024 * 1024  # 16MB

if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = MAX_FILE_SIZE

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def send_email_notification(to_email, subject, body):
    """Send email notification (basic implementation)"""
    if not EMAIL_ENABLED or not EMAIL_USER:
        logger.info(f"Email disabled or not configured. Would send to {to_email}: {subject}")
        return False
    
    try:
        msg = MIMEMultipart()
        msg['From'] = EMAIL_FROM
        msg['To'] = to_email
        msg['Subject'] = subject
        msg.attach(MIMEText(body, 'html'))
        
        server = smtplib.SMTP(EMAIL_HOST, EMAIL_PORT)
        server.starttls()
        server.login(EMAIL_USER, EMAIL_PASSWORD)
        server.send_message(msg)
        server.quit()
        
        logger.info(f"Email sent to {to_email}: {subject}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email to {to_email}: {str(e)}")
        return False

def create_notification(user_id, message, notif_type="info"):
    """Create a notification entry with automatic format migration"""
    notification_id = str(uuid.uuid4())
    new_notification = {
        "notifid": notification_id,
        "userid": str(user_id),
        "message": message,
        "type": notif_type,
        "date": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "read": "false"
    }
    
    expected_fields = list(new_notification.keys())
    file_exists = os.path.exists("notifications.csv")
    needs_migration = False
    
    # Check if file exists and has old format (4 columns) - migrate if needed
    if file_exists and os.path.getsize("notifications.csv") > 0:
        try:
            with open("notifications.csv", "r", newline="", encoding="utf-8") as f:
                reader = csv.DictReader(f)
                # Check header to see if it's old format
                if reader.fieldnames:
                    # Check if format matches (old format has 4 fields, new has 6)
                    if len(reader.fieldnames) != len(expected_fields) or set(reader.fieldnames) != set(expected_fields):
                        needs_migration = True
                        # Old format detected - migrate to new format
                        old_notifications = []
                        for row in reader:
                            # Convert old format to new format
                            # Handle both possible old formats: userid,notifid,message,date or notifid,userid,message,date
                            old_notifications.append({
                                "notifid": row.get("notifid", ""),
                                "userid": row.get("userid", ""),
                                "message": row.get("message", ""),
                                "type": "info",  # Default type for old notifications
                                "date": row.get("date", ""),
                                "read": "false"  # Default read status
                            })
                        
                        # Write migrated data with new format
                        with open("notifications.csv", "w", newline="", encoding="utf-8") as f:
                            writer = csv.DictWriter(f, fieldnames=expected_fields)
                            writer.writeheader()
                            if old_notifications:
                                writer.writerows(old_notifications)
        except (csv.Error, KeyError, ValueError, IOError) as e:
            # If file is corrupted, create new one
            logger.warning(f"Error reading notifications.csv, creating new file: {str(e)}")
            file_exists = False
            needs_migration = False
    
    # Append new notification
    with open("notifications.csv", "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=expected_fields)
        # Only write header if file is new (not if it was migrated, since header was already written)
        if not file_exists or (not needs_migration and os.path.getsize("notifications.csv") == 0):
            writer.writeheader()
        writer.writerow(new_notification)
    
    return notification_id

#validate session based on given tokenid
def session_validate():
    """
    Validate session by checking user_id cookie from SSO.
    SSO backend sets 'user_id' cookie after successful authentication.
    """
    # Check if user_id cookie exists (set by SSO backend)
    user_id = request.cookies.get('user_id')
    if user_id:
        # Cookie exists, session is valid
        return {"user_id": user_id}
    
    # Fallback: Try to validate by checking SSO redirect
    try:
        # Allow redirects but don't follow to localhost:5173
        response = requests.get(
            "http://localhost:8000/sso/login?service=http://localhost:5173/login", 
            cookies=request.cookies.to_dict(),
            allow_redirects=True,
            timeout=5
        )
        print("=== Kết quả kiểm tra redirect SSO ===")
        print(f"Mã trạng thái cuối cùng: {response.status_code}")
        print(f"URL cuối cùng sau tất cả các redirect: {response.url}")
        print(f"Số lần redirect: {len(response.history)}")
        found = False
        if response.history:
            print("\nLịch sử redirect:")
            for i, r in enumerate(response.history):
                print(f"{i+1}. {r.status_code} {r.url}")
                if r.status_code == 302:
                    found = True
                    break
        else:
            return None
        if not found:
            return None
        # Check if user_id cookie is in response
        if 'user_id' in request.cookies:
            return {"user_id": request.cookies.get('user_id')}
        return request.cookies.to_dict()
    except requests.exceptions.ConnectionError:
        # Frontend not running, try to validate without following redirect
        try:
            response = requests.get(
                "http://localhost:8000/sso/login?service=http://localhost:5173/login",
                cookies=request.cookies.to_dict(),
                allow_redirects=False,
                timeout=5
            )
            # If we get a redirect (302), session is valid
            if response.status_code == 302:
                print("Session validated (redirect to service)")
                if 'user_id' in request.cookies:
                    return {"user_id": request.cookies.get('user_id')}
                return request.cookies.to_dict()
            return None
        except Exception as e:
            print(f"Session validation error: {e}")
            return None
    except Exception as e:
        print(f"Session validation error: {e}")
        return None

def identification(id = None):
    cookie_val = session_validate()
    if cookie_val is None:
        return {
            "selfid" : None,
            "name": None,
            "role": None,
            "state": None,
            "major": None
        }
    key = ""
    if id is not None:
        key = str(id).strip()
    else:
        key = str(cookie_val["user_id"]).strip()
    try:
        response = requests.get("http://127.0.0.1:7999/user?user_id=" + key)
        if response.status_code == 200:
            data = response.json()
            print(data["name"])
            return {
                    "selfid": data.get("user_id", None),
                    "name": data.get("name", None),
                    "role": data.get("role", None),
                    "state": data.get("status", None),
                    "major": data.get("major", None)
                }
        else:
            return {
                "selfid": None,
                "name": None,
                "role": None,
                "state": None,
                "major": None
            }
    except requests.exceptions.RequestException:
        return {
                "selfid": None,
                "name": None,
                "role": None,
                "state": None,
                "major": None
            }
    
def read_notifications():
    cookie_val = session_validate()
    if cookie_val is None:
        return None
    key = cookie_val["user_id"]
    notifications = []
    try:
        with open("notifications.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["userid"] == str(key):
                    notifications.append({
                        "id": row["notifid"],
                        "message": row["message"],
                        "date": row["date"]
                    })
        return notifications
    except FileNotFoundError:
        return []
    
def read_messages():
    cookie_val = session_validate()
    if cookie_val is None:
        return None
    key = cookie_val["user_id"]
    messages = []
    usermap = {}
    try:
        with open("roles.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                usermap[row["userid"]] = row["name"]
    except FileNotFoundError:
        return None
    try:
        with open("messages.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["userid"] == str(key):
                    messages.append({
                        "id": row["messageid"],
                        "to": usermap[row["receiverid"]],
                        "message": row["message"],
                        "date": row["date"]
                    })
            return messages
    except FileNotFoundError:
        return []
    

def read_events(all=False):
    cookie_val = session_validate()
    if cookie_val is None:
        return []
    
    key = cookie_val["user_id"]
    events = []
    
    try:
        if all:
            with open("sessions.csv", newline="", encoding="utf-8") as csvfile:
                reader = csv.DictReader(csvfile)
                with open("events.csv", newline="", encoding="utf-8") as csvfile2:
                    reader2 = csv.DictReader(csvfile2)
                    with open("roomcapacity.csv", newline="", encoding="utf-8") as csvfile3:
                        reader3 = csv.DictReader(csvfile3)
                        roommap = {row3["room"]: row3["capacity"] for row3 in reader3}
                        csvfile3.seek(0)
                        joined_event_ids = {row2["eventid"] for row2 in reader2 if row2["userid"] == str(key)}
                        csvfile2.seek(0)
                        for row in reader:
                            data = identification(row["tutorid"])
                            events.append({
                                "id": row["eventid"],
                                "title": row["title"],
                                "date": row["date"],
                                "timestart": row["timestart"],
                                "timeend": row["timeend"],
                                "room": row["room"],
                                "capacity": roommap.get(row["room"], "Unknown"),
                                "num_joined": len([1 for r in reader2 if r["eventid"] == row["eventid"]]),
                                "status": "joined" if row["eventid"] in joined_event_ids and row["status"]=="upcoming" else "completed" if row["status"]=="completed" else "available",
                                "tutorname": data.get("name", "Unknown"),
                                "major": data.get("major", "Unknown"),
                                "session_type": row.get("session_type", "offline")  # online, offline, hybrid
                            })
                            csvfile2.seek(0)
        else:
            with open("sessions.csv", newline="", encoding="utf-8") as csvfile:
                reader = csv.DictReader(csvfile)
                with open("events.csv", newline="", encoding="utf-8") as csvfile2:
                    reader2 = csv.DictReader(csvfile2)
                    joined_event_ids = {row2["eventid"] for row2 in reader2 if row2["userid"] == str(key)}
                    csvfile2.seek(0)
                    for row in reader:
                        if row["eventid"] in joined_event_ids or row["tutorid"] == str(key):
                            events.append({
                                "id": row["eventid"],
                                "title": row["title"],
                                "date": row["date"],
                                "timestart": row["timestart"],
                                "timeend": row["timeend"],
                                "room": row["room"],
                                "status": row["status"],
                                "tutorid": row["tutorid"]
                            })
                
        return events
    except FileNotFoundError:
        return []
    
def fetch_sessions():
    cookie_val = session_validate()
    if cookie_val is None:
        return []
    
    key = cookie_val["user_id"]
    sessions = []
    room_map = {}
    session_map = {}
    try:
        #get room cap
        with open("roomcapacity.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                room_map[row["room"]] = row["capacity"]

        #map event with current joined
        with open("events.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if session_map.get(row["eventid"]) is None:
                    session_map[row["eventid"]] = 1
                else:
                    session_map[row["eventid"]] += 1

        with open("sessions.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["tutorid"] == str(key) and row["status"] == "upcoming":
                    sessions.append({
                        "sessionid": row["eventid"],
                        "room": row["room"],
                        "capacity": room_map[row["room"]],
                        "joined": session_map.get(row["eventid"]) if session_map.get(row["eventid"]) is not None else 0,
                        "title": row["title"],
                        "timestart": row["timestart"],
                        "timeend": row["timeend"]
                    })
            
            return sessions

    except FileNotFoundError:
        return []
        

# Validate ticket from SSO and set session cookie
@app.route("/api/validate-ticket", methods=["GET"])
def validate_ticket():
    """Validate CAS ticket and set session cookie"""
    ticket = request.args.get('ticket')
    if not ticket:
        return jsonify({"success": False, "error": "Missing ticket parameter"}), 400
    
    try:
        # Validate ticket with CAS server
        validate_url = f"http://localhost:8000/sso/serviceValidate?service=http://localhost:5173/login&ticket={ticket}"
        response = requests.get(validate_url, timeout=5)
        
        if response.status_code == 200:
            # Parse CAS XML response to get user
            root = ET.fromstring(response.text)
            
            # Find user in CAS response (try different namespace formats)
            user_element = None
            # Try standard CAS namespace
            user_element = root.find('.//{http://www.yale.edu/tp/cas}user')
            if user_element is None:
                # Try without namespace
                user_element = root.find('.//user')
            if user_element is None:
                # Try with different namespace format
                for elem in root.iter():
                    if elem.tag.endswith('user') or elem.tag == 'user':
                        user_element = elem
                        break
            
            if user_element is not None:
                username = user_element.text
                
                # Get Django User ID from username by querying Django database
                # For now, we rely on the cookie already set by Django SSO
                # The cookie 'user_id' is set by sso_backend/view.py CustomLoginView
                # which contains request.user.pk (the numeric Django User ID)
                
                logger.info(f"Ticket validated successfully for user {username}")
                return jsonify({"success": True, "username": username})
        
        return jsonify({"success": False, "error": "Invalid ticket"}), 401
    except Exception as e:
        logger.error(f"Error validating ticket: {str(e)}")
        return jsonify({"success": False, "error": str(e)}), 500

#set cookie for error checking (gonna delete later)
@app.route("/set-cookie")
def set_cookie():
    resp = make_response(jsonify({"status": "cookie set"}))
    cookie_value = json.dumps({
        "token_type": "refresh",
        "exp": 1764492775, # Thời gian hết hạn (Unix timestamp)
        "iat": 1764406375, # Thời gian tạo (Issued At)
        "jti": "93e37f741c954dcdb9ba07de80fbbb71", # ID token duy nhất
        "user_id": 6
    })
    resp.set_cookie("session", cookie_value, httponly=True, samesite="None", secure=True)

    #then add the tokenid into the database
    with open("ticket.csv", "a", newline="", encoding="utf-8") as csvfile:
        writer = csv.DictWriter(csvfile, ["ticketid"])
        writer.writerow({"ticketid" : "93e37f741c954dcdb9ba07de80fbbb71"})
    return resp

@app.route("/api/notifications", methods=["GET"])
def get_notifications():
    data = read_notifications()
    if data is None:
        return redirect(url_for("get_identity"))
    return jsonify(data)

@app.route("/api/messages", methods=["GET"])
def get_messages():
    data = read_messages()
    if data is None:
        return redirect(url_for("get_identity"))
    return jsonify(data)

@app.route("/api/identity", methods=["GET"])
def get_identity():
    data = identification()
    return jsonify(data)

@app.route("/api/user", methods=["GET"])
def get_user():
    user_id = request.args.get("id")

    if not user_id:
        return jsonify({"success": False, "error": "Missing 'id' query parameter"}), 400

    data = identification(user_id)
    return jsonify(data)

@app.route("/api/events", methods=["GET"])
def get_events():
    data = read_events()
    return jsonify(data)

@app.route("/api/sessions", methods=["GET"])
def get_sessions():
    data = read_events(all=True)
    return jsonify(data)

@app.route("/api/sessions/<eventid>", methods=["POST"])
def subscribe_session(eventid):
    cookie_val = session_validate()
    if cookie_val is None:
        return jsonify({"success": False, "error": "Unauthorized"}), 401
    key = cookie_val["user_id"]
    
    if not eventid:
        return jsonify({"success": False, "error": "Missing 'eventid'"}), 400
    
    # Check if session exists and is available
    try:
        session_exists = False
        with open("sessions.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["eventid"] == eventid and row["status"] == "upcoming":
                    session_exists = True
                    break
        if not session_exists:
            return jsonify({"success": False, "error": "Session not found or not available"}), 404
    except FileNotFoundError:
        return jsonify({"success": False, "error": "Sessions file not found"}), 500
    
    # Check if already subscribed
    try:
        with open("events.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["eventid"] == eventid and row["userid"] == str(key):
                    return jsonify({"success": False, "error": "Already subscribed"}), 400
    except FileNotFoundError:
        pass
    
    # Check room capacity before subscribing
    try:
        session_info = None
        with open("sessions.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["eventid"] == eventid:
                    session_info = row
                    break
        
        if session_info:
            # Get room capacity
            room_capacity = None
            with open("roomcapacity.csv", newline="", encoding="utf-8") as csvfile:
                reader = csv.DictReader(csvfile)
                for row in reader:
                    if row["room"] == session_info["room"]:
                        room_capacity = int(row["capacity"])
                        break
            
            if room_capacity:
                # Count current registrations
                current_registrations = 0
                with open("events.csv", newline="", encoding="utf-8") as csvfile:
                    reader = csv.DictReader(csvfile)
                    for row in reader:
                        if row["eventid"] == eventid:
                            current_registrations += 1
                
                if current_registrations >= room_capacity:
                    return jsonify({"success": False, "error": "Session is full. Please check waitlist or choose another session."}), 400
    except (FileNotFoundError, ValueError, KeyError) as e:
        logger.warning(f"Could not check capacity: {str(e)}")
        # Continue anyway if capacity check fails
    
    # Add entry in events.csv
    row = {
        "eventid": eventid,
        "userid": str(key)
    }
    file_exists = os.path.exists("events.csv")
    with open("events.csv", "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=row.keys())
        if not file_exists or os.path.getsize("events.csv") == 0:
            writer.writeheader()
        writer.writerow(row)
    
    # Create notification for student
    try:
        with open("sessions.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for session_row in reader:
                if session_row["eventid"] == eventid:
                    create_notification(key, f"Bạn đã đăng ký buổi học '{session_row['title']}'", "info")
                    break
    except FileNotFoundError:
        pass
    
    logger.info(f"User {key} subscribed to session {eventid}")
    return jsonify({"success": True, "status": "subscribed"})

@app.route("/api/sessions/<eventid>", methods=["DELETE"])
def unsubscribe_session(eventid):
    cookie_val = session_validate()
    if cookie_val is None:
        return jsonify({"success": False, "error": "Unauthorized"}), 401
    key = cookie_val["user_id"]
    if not eventid:
        return jsonify({"success": False, "error": "Missing 'eventid'"}), 400
    #remove entry in events.csv
    keep = []
    deleted = False
    try:
        with open("events.csv", "r", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["eventid"] == eventid and row["userid"] == str(key):
                    deleted = True
                    continue
                keep.append(row)
        
        if deleted:
            with open("events.csv", "w", newline="", encoding="utf-8") as csvfile:
                writer = csv.DictWriter(csvfile, ["eventid", "userid"])
                writer.writeheader()
                if keep:
                    writer.writerows(keep)
            
            # Create notification for student
            try:
                with open("sessions.csv", newline="", encoding="utf-8") as csvfile:
                    reader = csv.DictReader(csvfile)
                    for session_row in reader:
                        if session_row["eventid"] == eventid:
                            create_notification(key, f"Bạn đã hủy đăng ký buổi học '{session_row['title']}'", "info")
                            break
            except FileNotFoundError:
                pass
            
            logger.info(f"User {key} unsubscribed from session {eventid}")
            return jsonify({"success": True, "status": "unsubscribed"})
        else:
            return jsonify({"success": False, "error": "Registration not found"}), 404
    except FileNotFoundError:
        return jsonify({"success": False, "error": "Events file not found"}), 500

@app.route("/logout")
def logout():
    """Logout user and clear session cookie"""
    # Call SSO logout
    try:
        requests.get("http://localhost:8000/sso/logout", cookies=request.cookies.to_dict())
    except Exception as e:
        logger.warning(f"SSO logout error: {str(e)}")
    
    # Clear Flask session cookie
    resp = make_response(jsonify({
        "status": "success",
        "message": "Logged out successfully"
    }))
    resp.set_cookie("user_id", "", expires=0, max_age=0)
    
    return resp

@app.route("/api/create-event", methods=["POST"])
def create_event():
    # Validate authentication and authorization
    tutor = identification()
    if tutor["selfid"] is None or tutor["role"] != "tutor":
        return jsonify({"success": False, "ErrorCode": "Unauthorized", "error": "Only tutors can create events"}), 403
    
    data = request.json
    
    # Validate required fields
    if not data.get("title") or not data.get("room") or not data.get("start") or not data.get("end"):
        return jsonify({"success": False, "ErrorCode": "4", "error": "Missing required fields"}), 400
    
    eventid = str(uuid.uuid4())
    userid = tutor["selfid"]

    new_row = {
        "eventid": eventid,
        "title": data.get("title", ""),
        "userid": str(userid),
        "date": str(data.get("start")).split("T")[0],  # YYYY-MM-DD
        "timestart": data.get("start", ""),
        "timeend": data.get("end", ""),
        "room": data.get("room", ""),
        "status": data.get("status", "upcoming"),
        "tutorid": str(userid),
        "session_type": data.get("session_type", "offline")  # online, offline, hybrid
    }

    # Check if room exists first
    room_map = {}
    try:
        with open("roomcapacity.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                room_map[row["room"]] = row["capacity"]
    except FileNotFoundError:
        return jsonify({"success": False, "ErrorCode": "3", "error": "Room capacity file not found"}), 500
    
    if room_map.get(new_row["room"]) is None:
        return jsonify({"success": False, "ErrorCode": "3", "error": "Room not found"}), 404

    # Check for time overlap (room and tutor)
    fmt = "%Y-%m-%dT%H:%M:%S.%fZ"
    try:
        s2 = datetime.strptime(new_row["timestart"], fmt)
        e2 = datetime.strptime(new_row["timeend"], fmt)
        
        if s2 >= e2:
            return jsonify({"success": False, "ErrorCode": "1", "error": "Invalid time range"}), 400
        
        with open("sessions.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["status"] == "upcoming":
                    s1 = datetime.strptime(row["timestart"], fmt)
                    e1 = datetime.strptime(row["timeend"], fmt)
                    
                    # Check room overlap
                    if row["room"] == new_row["room"]:
                        if s2 < e1 and e2 > s1:
                            return jsonify({"success": False, "ErrorCode": "2", "error": "Room is busy at this time"}), 400
                    
                    # Check tutor overlap (same tutor cannot have overlapping sessions)
                    if row["tutorid"] == str(userid):
                        if s2 < e1 and e2 > s1:
                            return jsonify({"success": False, "ErrorCode": "6", "error": "You already have another session at this time"}), 400
    except FileNotFoundError:
        pass
    except ValueError as e:
        return jsonify({"success": False, "ErrorCode": "5", "error": f"Invalid date format: {str(e)}"}), 400

    # Save session
    file_exists = os.path.exists("sessions.csv")
    with open("sessions.csv", "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=new_row.keys())
        if not file_exists or os.path.getsize("sessions.csv") == 0:
            writer.writeheader()
        writer.writerow(new_row)

    logger.info(f"Session created: {eventid} by tutor {userid}")
    
    # Create notification for tutor
    create_notification(userid, f"Buổi học '{new_row['title']}' đã được tạo thành công", "success")

    return jsonify({"success": True, "ErrorCode": "0", "eventid": eventid})

@app.route("/api/fetch-sessions", methods=["GET"])
def get_session():
    data = fetch_sessions()
    return jsonify(data)

@app.route("/api/session/<sessionid>", methods=["GET"])
def get_session_detail(sessionid):
    """Get detailed information about a specific session"""
    cookie_val = session_validate()
    if cookie_val is None:
        return jsonify({"success": False, "error": "Unauthorized"}), 401
    
    try:
        session_info = None
        with open("sessions.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["eventid"] == str(sessionid):
                    session_info = row
                    break
        
        if not session_info:
            return jsonify({"success": False, "error": "Session not found"}), 404
        
        # Get tutor info
        tutor_info = identification(session_info["tutorid"])
        
        # Try to get tutor email from data core
        tutor_email = f"{tutor_info.get('selfid', '')}@hcmut.edu.vn"
        try:
            response = requests.get(f"http://127.0.0.1:7999/user?user_id={session_info['tutorid']}")
            if response.status_code == 200:
                user_data = response.json()
                if user_data.get("Email"):
                    tutor_email = user_data["Email"]
        except:
            pass
        
        # Get registered students
        registered_students = []
        try:
            with open("events.csv", newline="", encoding="utf-8") as csvfile:
                reader = csv.DictReader(csvfile)
                for row in reader:
                    if row["eventid"] == str(sessionid):
                        student_info = identification(row["userid"])
                        registered_students.append({
                            "user_id": student_info.get("selfid"),
                            "name": student_info.get("name", "Unknown"),
                            "major": student_info.get("major", ""),
                            "status": student_info.get("state", "")
                        })
        except FileNotFoundError:
            pass
        
        # Get materials for this session (from uploads and library)
        session_materials = []
        
        # 1. Get uploaded materials (from materials_upload.csv)
        try:
            materials_file = os.path.join(BASE_DIR, "materials_upload.csv")
            if os.path.exists(materials_file):
                with open(materials_file, newline="", encoding="utf-8") as csvfile:
                    reader = csv.DictReader(csvfile)
                    for row in reader:
                        # Match materials by subject or title similarity
                        if session_info["title"].lower() in row["subject"].lower() or \
                           row["subject"].lower() in session_info["title"].lower():
                            session_materials.append({
                                "materialid": row["materialid"],
                                "filename": row["filename"],
                                "subject": row["subject"],
                                "uploadedby": row["uploadedby"],
                                "uploadername": identification(row["uploadedby"]).get("name", "Unknown"),
                                "uploaddate": row["uploaddate"],
                                "filepath": row["filepath"],
                                "type": "uploaded"
                            })
        except FileNotFoundError:
            pass
        except Exception as e:
            logger.error(f"Error reading materials_upload.csv: {str(e)}")
        
        # 2. Try to get materials from HCMUT_LIBRARY if session title contains subject code
        # Extract potential subject code from title (e.g., "CO2011" from "Mô hình hóa Toán học (CO2011)")
        subject_code_match = re.search(r'\(([A-Z]{2}\d{4})\)', session_info["title"])
        if subject_code_match:
            subject_code = subject_code_match.group(1)
            try:
                response = requests.get(f"http://127.0.0.1:7999/materials/{subject_code}", timeout=5)
                if response.status_code == 200:
                    library_materials = response.json()
                    # Flatten library materials by category
                    for category, items in library_materials.items():
                        for item in items:
                            session_materials.append({
                                "title": item.get("title", ""),
                                "file_url": item.get("file_url", ""),
                                "file_type": item.get("type", ""),
                                "category": category,
                                "type": "library"
                            })
            except Exception as e:
                logger.error(f"Error fetching materials from library: {str(e)}")
        
        return jsonify({
            "success": True,
            "session": {
                "id": session_info["eventid"],
                "title": session_info["title"],
                "date": session_info["date"],
                "timestart": session_info["timestart"],
                "timeend": session_info["timeend"],
                "room": session_info["room"],
                "status": session_info["status"],
                "session_type": session_info.get("session_type", "offline"),
                "tutor": {
                    "id": tutor_info.get("selfid"),
                    "name": tutor_info.get("name", "Unknown"),
                    "email": f"{tutor_info.get('selfid', '')}@hcmut.edu.vn",  # Mock email
                    "major": tutor_info.get("major", "")
                },
                "registered_students": registered_students,
                "materials": session_materials
            }
        })
    except Exception as e:
        logger.error(f"Error getting session detail: {str(e)}")
        return jsonify({"success": False, "error": str(e)}), 500

@app.route("/api/reschedule-session/<sessionid>", methods=["PUT"])
def reschedule_session(sessionid):
    """Reschedule a session (change time/room)"""
    tutor = identification()
    if tutor["selfid"] is None or tutor["role"] != "tutor":
        return jsonify({"success": False, "error": "Unauthorized"}), 403
    
    data = request.json
    if not data.get("start") or not data.get("end"):
        return jsonify({"success": False, "error": "Missing start or end time"}), 400
    
    try:
        sessions = []
        session_found = False
        header = None
        
        with open("sessions.csv", "r", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            header = reader.fieldnames
            for row in reader:
                if row["eventid"] == str(sessionid):
                    if row["tutorid"] != str(tutor["selfid"]):
                        return jsonify({"success": False, "error": "Not authorized to reschedule this session"}), 403
                    session_found = True
                    # Update time
                    row["timestart"] = data.get("start", row["timestart"])
                    row["timeend"] = data.get("end", row["timeend"])
                    row["date"] = str(data.get("start")).split("T")[0]
                    if data.get("room"):
                        row["room"] = data.get("room")
                    if data.get("session_type"):
                        row["session_type"] = data.get("session_type")
                sessions.append(row)
        
        if not session_found:
            return jsonify({"success": False, "error": "Session not found"}), 404
        
        # Validate new time doesn't conflict
        fmt = "%Y-%m-%dT%H:%M:%S.%fZ"
        new_start = datetime.strptime(data.get("start"), fmt)
        new_end = datetime.strptime(data.get("end"), fmt)
        # Get room from updated session or from request
        updated_session = next((s for s in sessions if s["eventid"] == str(sessionid)), None)
        new_room = data.get("room") or (updated_session["room"] if updated_session else None)
        if not new_room:
            return jsonify({"success": False, "error": "Room is required"}), 400
        
        if new_start >= new_end:
            return jsonify({"success": False, "error": "Invalid time range"}), 400
        
        # Check room availability
        room_map = {}
        try:
            with open("roomcapacity.csv", newline="", encoding="utf-8") as csvfile:
                reader = csv.DictReader(csvfile)
                for row in reader:
                    room_map[row["room"]] = row["capacity"]
        except FileNotFoundError:
            return jsonify({"success": False, "error": "Room capacity file not found"}), 500
        
        if room_map.get(new_room) is None:
            return jsonify({"success": False, "error": "Room not found"}), 404
        
        # Check for conflicts (excluding current session)
        for session in sessions:
            if session["eventid"] != str(sessionid) and session["status"] == "upcoming":
                s1 = datetime.strptime(session["timestart"], fmt)
                e1 = datetime.strptime(session["timeend"], fmt)
                
                # Check room overlap
                if session["room"] == new_room:
                    if new_start < e1 and new_end > s1:
                        return jsonify({"success": False, "error": "Room is busy at this time"}), 400
                
                # Check tutor overlap (same tutor cannot have overlapping sessions)
                if session["tutorid"] == str(tutor["selfid"]):
                    if new_start < e1 and new_end > s1:
                        return jsonify({"success": False, "error": "You already have another session at this time"}), 400
        
        # Save updated sessions
        with open("sessions.csv", "w", newline="", encoding="utf-8") as csvfile:
            if header:
                writer = csv.DictWriter(csvfile, fieldnames=header)
                writer.writeheader()
                if sessions:
                    writer.writerows(sessions)
        
        return jsonify({"success": True, "message": "Session rescheduled successfully"})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route("/api/delete-session/<sessionid>", methods=["DELETE"])
def delete_session(sessionid):
    tutor = identification()
    if tutor["selfid"] is None or tutor["role"] != "tutor":
        return jsonify({"success": False, "error": "Unauthorized"}), 403
    
    try:
        # Delete session
        sessions = []
        header = None
        session_found = False
        
        with open("sessions.csv", "r", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            header = reader.fieldnames
            for row in reader:
                if row["eventid"] == str(sessionid):
                    if row["tutorid"] != str(tutor["selfid"]):
                        return jsonify({"success": False, "error": "Not authorized to delete this session"}), 403
                    session_found = True
                    continue
                sessions.append(row)
        
        if not session_found:
            return jsonify({"success": False, "error": "Session not found"}), 404
        
        with open("sessions.csv", "w", newline="", encoding="utf-8") as csvfile:
            if header:
                writer = csv.DictWriter(csvfile, fieldnames=header)
                writer.writeheader()
                if sessions:
                    writer.writerows(sessions)

        # Delete Events (unsubscribe all students)
        events = []
        header_events = None
        try:
            with open("events.csv", "r", newline="", encoding="utf-8") as csvfile:
                reader = csv.DictReader(csvfile)
                header_events = reader.fieldnames
                for row in reader:
                    if row["eventid"] != str(sessionid):
                        events.append(row)
            
            with open("events.csv", "w", newline="", encoding="utf-8") as csvfile:
                if header_events:
                    writer = csv.DictWriter(csvfile, fieldnames=header_events)
                    writer.writeheader()
                    if events:
                        writer.writerows(events)
        except FileNotFoundError:
            pass

        return jsonify({"success": True, "message": "Session deleted successfully"})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


# ============= RATING & REVIEW APIs =============
@app.route("/api/ratings/<tutor_id>", methods=["GET"])
def get_tutor_ratings(tutor_id):
    """Get all ratings for a specific tutor"""
    ratings = []
    try:
        with open("ratings.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            total = 0
            count = 0
            for row in reader:
                if row["tutorid"] == str(tutor_id):
                    rating_data = {
                        "ratingid": row["ratingid"],
                        "studentid": row["studentid"],
                        "studentname": identification(row["studentid"]).get("name", "Unknown"),
                        "rating": int(row["rating"]),
                        "comment": row["comment"],
                        "date": row["date"]
                    }
                    ratings.append(rating_data)
                    total += int(row["rating"])
                    count += 1
            
            avg_rating = round(total / count, 1) if count > 0 else 0
            return jsonify({"ratings": ratings, "average": avg_rating, "count": count})
    except FileNotFoundError:
        return jsonify({"ratings": [], "average": 0, "count": 0})

@app.route("/api/ratings", methods=["POST"])
def add_rating():
    """Add a new rating for a tutor"""
    cookie_val = session_validate()
    if cookie_val is None:
        return jsonify({"success": False, "error": "Unauthorized"}), 401
    
    data = request.json
    if not data:
        return jsonify({"success": False, "error": "Missing request data"}), 400
    
    # Validate required fields
    if not data.get("tutorid"):
        return jsonify({"success": False, "error": "Missing tutorid"}), 400
    
    # Validate rating value (1-5)
    rating_value = data.get("rating", 5)
    try:
        rating_value = int(rating_value)
        if rating_value < 1 or rating_value > 5:
            return jsonify({"success": False, "error": "Rating must be between 1 and 5"}), 400
    except (ValueError, TypeError):
        return jsonify({"success": False, "error": "Invalid rating value"}), 400
    
    rating_id = str(uuid.uuid4())
    
    new_rating = {
        "ratingid": rating_id,
        "tutorid": str(data.get("tutorid")),
        "studentid": str(cookie_val["user_id"]),
        "rating": str(rating_value),
        "comment": data.get("comment", ""),
        "date": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }
    
    # Check if student already rated this tutor
    try:
        with open("ratings.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["tutorid"] == new_rating["tutorid"] and row["studentid"] == new_rating["studentid"]:
                    return jsonify({"success": False, "error": "Already rated this tutor"}), 400
    except FileNotFoundError:
        pass
    
    file_exists = os.path.exists("ratings.csv")
    with open("ratings.csv", "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=new_rating.keys())
        if not file_exists or os.path.getsize("ratings.csv") == 0:
            writer.writeheader()
        writer.writerow(new_rating)
    
    return jsonify({"success": True, "ratingid": rating_id})

@app.route("/api/ratings/<rating_id>", methods=["DELETE"])
def delete_rating(rating_id):
    """Delete a rating (student can only delete their own)"""
    cookie_val = session_validate()
    if cookie_val is None:
        return jsonify({"success": False, "error": "Unauthorized"}), 401
    
    keep = []
    deleted = False
    header = None
    try:
        with open("ratings.csv", "r", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            header = reader.fieldnames
            for row in reader:
                if row["ratingid"] == rating_id:
                    if row["studentid"] == str(cookie_val["user_id"]):
                        deleted = True
                        continue
                    else:
                        return jsonify({"success": False, "error": "Cannot delete other's rating"}), 403
                keep.append(row)
        
        if deleted:
            with open("ratings.csv", "w", newline="", encoding="utf-8") as csvfile:
                if header:
                    writer = csv.DictWriter(csvfile, fieldnames=header)
                    writer.writeheader()
                    if keep:
                        writer.writerows(keep)
            return jsonify({"success": True})
        else:
            return jsonify({"success": False, "error": "Rating not found"}), 404
    except FileNotFoundError:
        return jsonify({"success": False, "error": "No ratings found"}), 404

# ============= SEARCH & FILTER APIs =============
@app.route("/api/search-sessions", methods=["GET"])
def search_sessions():
    """Search and filter sessions by various criteria"""
    date = request.args.get("date")
    tutor_name = request.args.get("tutor")
    subject = request.args.get("subject")
    room = request.args.get("room")
    status = request.args.get("status")
    
    all_sessions = read_events(all=True)
    filtered = all_sessions
    
    if date:
        filtered = [s for s in filtered if s["date"] == date]
    
    if tutor_name:
        filtered = [s for s in filtered if tutor_name.lower() in s.get("tutorname", "").lower()]
    
    if subject:
        filtered = [s for s in filtered if subject.lower() in s.get("title", "").lower()]
    
    if room:
        filtered = [s for s in filtered if s.get("room", "") == room]
    
    if status:
        filtered = [s for s in filtered if s.get("status", "") == status]
    
    return jsonify(filtered)

# ============= ROOM MANAGEMENT APIs (Admin Only) =============
@app.route("/api/rooms", methods=["GET"])
def get_rooms():
    """Get all rooms"""
    rooms = []
    try:
        with open("roomcapacity.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                rooms.append({
                    "room": row["room"],
                    "capacity": row["capacity"]
                })
        return jsonify(rooms)
    except FileNotFoundError:
        return jsonify([])

@app.route("/api/rooms", methods=["POST"])
def add_room():
    """Add a new room (Admin only)"""
    user = identification()
    if user["role"] != "admin":
        return jsonify({"success": False, "error": "Admin access required"}), 403
    
    data = request.json
    new_room = {
        "room": data.get("room", ""),
        "capacity": data.get("capacity", "0")
    }
    
    # Check if room already exists
    try:
        with open("roomcapacity.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["room"] == new_room["room"]:
                    return jsonify({"success": False, "error": "Room already exists"}), 400
    except FileNotFoundError:
        pass
    
    file_exists = os.path.exists("roomcapacity.csv")
    with open("roomcapacity.csv", "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=new_room.keys())
        if not file_exists or os.path.getsize("roomcapacity.csv") == 0:
            writer.writeheader()
        writer.writerow(new_room)
    
    return jsonify({"success": True})

@app.route("/api/rooms/<room_name>", methods=["PUT"])
def update_room(room_name):
    """Update room capacity (Admin only)"""
    user = identification()
    if user["role"] != "admin":
        return jsonify({"success": False, "error": "Admin access required"}), 403
    
    data = request.json
    rooms = []
    updated = False
    
    try:
        with open("roomcapacity.csv", "r", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["room"] == room_name:
                    row["capacity"] = data.get("capacity", row["capacity"])
                    updated = True
                rooms.append(row)
        
        if updated:
            with open("roomcapacity.csv", "w", newline="", encoding="utf-8") as csvfile:
                writer = csv.DictWriter(csvfile, fieldnames=["room", "capacity"])
                writer.writeheader()
                writer.writerows(rooms)
            return jsonify({"success": True})
        else:
            return jsonify({"success": False, "error": "Room not found"}), 404
    except FileNotFoundError:
        return jsonify({"success": False, "error": "No rooms found"}), 404

@app.route("/api/rooms/<room_name>", methods=["DELETE"])
def delete_room(room_name):
    """Delete a room (Admin only)"""
    user = identification()
    if user["role"] != "admin":
        return jsonify({"success": False, "error": "Admin access required"}), 403
    
    rooms = []
    deleted = False
    
    try:
        with open("roomcapacity.csv", "r", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["room"] == room_name:
                    deleted = True
                    continue
                rooms.append(row)
        
        if deleted:
            with open("roomcapacity.csv", "w", newline="", encoding="utf-8") as csvfile:
                writer = csv.DictWriter(csvfile, fieldnames=["room", "capacity"])
                writer.writeheader()
                writer.writerows(rooms)
            return jsonify({"success": True})
        else:
            return jsonify({"success": False, "error": "Room not found"}), 404
    except FileNotFoundError:
        return jsonify({"success": False, "error": "No rooms found"}), 404

# ============= STATISTICS & REPORTS APIs (Admin Only) =============
@app.route("/api/statistics", methods=["GET"])
def get_statistics():
    """Get system statistics (Admin only)"""
    user = identification()
    if user["role"] != "admin":
        return jsonify({"success": False, "error": "Admin access required"}), 403
    
    stats = {
        "total_sessions": 0,
        "upcoming_sessions": 0,
        "completed_sessions": 0,
        "total_users": 0,
        "total_students": 0,
        "total_tutors": 0,
        "total_rooms": 0,
        "total_registrations": 0,
        "popular_rooms": []
    }
    
    # Count sessions
    try:
        with open("sessions.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                stats["total_sessions"] += 1
                if row["status"] == "upcoming":
                    stats["upcoming_sessions"] += 1
                elif row["status"] == "completed":
                    stats["completed_sessions"] += 1
    except FileNotFoundError:
        pass
    
    # Count rooms
    try:
        with open("roomcapacity.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            stats["total_rooms"] = sum(1 for _ in reader)
    except FileNotFoundError:
        pass
    
    # Count registrations
    try:
        with open("events.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            stats["total_registrations"] = sum(1 for _ in reader)
    except FileNotFoundError:
        pass
    
    # Get popular rooms (most used)
    room_usage = {}
    try:
        with open("sessions.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                room = row["room"]
                room_usage[room] = room_usage.get(room, 0) + 1
        
        stats["popular_rooms"] = [{"room": k, "count": v} for k, v in sorted(room_usage.items(), key=lambda x: x[1], reverse=True)[:5]]
    except FileNotFoundError:
        pass
    
    return jsonify(stats)

@app.route("/api/statistics/attendance", methods=["GET"])
def get_attendance_stats():
    """Get attendance statistics for all sessions"""
    user = identification()
    if user["role"] != "admin":
        return jsonify({"success": False, "error": "Admin access required"}), 403
    
    attendance = []
    
    try:
        with open("sessions.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            sessions = list(reader)
        
        with open("events.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            registrations = list(reader)
        
        for session in sessions:
            count = sum(1 for r in registrations if r["eventid"] == session["eventid"])
            attendance.append({
                "eventid": session["eventid"],
                "title": session["title"],
                "date": session["date"],
                "room": session["room"],
                "registered": count,
                "status": session["status"]
            })
        
        return jsonify(attendance)
    except FileNotFoundError:
        return jsonify([])

# ============= MATERIAL UPLOAD/DOWNLOAD APIs =============
@app.route("/api/materials", methods=["GET"])
def get_materials():
    """Get all uploaded materials"""
    materials = []
    try:
        with open("materials_upload.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                materials.append({
                    "materialid": row["materialid"],
                    "filename": row["filename"],
                    "subject": row["subject"],
                    "uploadedby": row["uploadedby"],
                    "uploadername": identification(row["uploadedby"]).get("name", "Unknown"),
                    "uploaddate": row["uploaddate"],
                    "filepath": row["filepath"]
                })
        return jsonify(materials)
    except FileNotFoundError:
        return jsonify([])

@app.route("/api/materials/upload", methods=["POST"])
def upload_material():
    """Upload a new material file"""
    cookie_val = session_validate()
    if cookie_val is None:
        return jsonify({"success": False, "error": "Unauthorized"}), 401
    
    if 'file' not in request.files:
        return jsonify({"success": False, "error": "No file provided"}), 400
    
    file = request.files['file']
    subject = request.form.get('subject', 'General')
    
    if file.filename == '':
        return jsonify({"success": False, "error": "No file selected"}), 400
    
    if file and allowed_file(file.filename):
        # Check file size
        file.seek(0, os.SEEK_END)
        file_size = file.tell()
        file.seek(0)
        
        if file_size > MAX_FILE_SIZE:
            return jsonify({"success": False, "error": f"File size exceeds maximum allowed size ({MAX_FILE_SIZE / (1024*1024)}MB)"}), 400
        
        filename = secure_filename(file.filename)
        material_id = str(uuid.uuid4())
        unique_filename = f"{material_id}_{filename}"
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
        
        file.save(filepath)
        
        new_material = {
            "materialid": material_id,
            "filename": filename,
            "subject": subject,
            "uploadedby": str(cookie_val["user_id"]),
            "uploaddate": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "filepath": unique_filename
        }
        
        file_exists = os.path.exists("materials_upload.csv")
        with open("materials_upload.csv", "a", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=new_material.keys())
            if not file_exists or os.path.getsize("materials_upload.csv") == 0:
                writer.writeheader()
            writer.writerow(new_material)
        
        return jsonify({"success": True, "materialid": material_id})
    else:
        return jsonify({"success": False, "error": "Invalid file type"}), 400

@app.route("/api/materials/download/<material_id>", methods=["GET"])
def download_material(material_id):
    """Download a material file"""
    try:
        materials_file = os.path.join(BASE_DIR, "materials_upload.csv")
        if not os.path.exists(materials_file):
            logger.error("materials_upload.csv not found")
            return jsonify({"success": False, "error": "No materials found"}), 404
        
        with open(materials_file, newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["materialid"] == material_id:
                    filepath = os.path.join(app.config['UPLOAD_FOLDER'], row["filepath"])
                    logger.info(f"Attempting to download: {filepath}")
                    
                    if os.path.exists(filepath):
                        return send_file(
                            filepath,
                            as_attachment=True,
                            download_name=row["filename"],
                            mimetype='application/octet-stream'
                        )
                    else:
                        logger.error(f"File not found at path: {filepath}")
                        return jsonify({"success": False, "error": f"File not found at: {filepath}"}), 404
        
        logger.warning(f"Material ID {material_id} not found in CSV")
        return jsonify({"success": False, "error": "Material not found"}), 404
    except Exception as e:
        logger.error(f"Error downloading material {material_id}: {str(e)}")
        return jsonify({"success": False, "error": str(e)}), 500

@app.route("/api/materials/<material_id>", methods=["DELETE"])
def delete_material(material_id):
    """Delete a material (uploader or admin only)"""
    cookie_val = session_validate()
    if cookie_val is None:
        return jsonify({"success": False, "error": "Unauthorized"}), 401
    
    user = identification()
    materials = []
    deleted = False
    file_to_delete = None
    header = None
    
    try:
        with open("materials_upload.csv", "r", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            header = reader.fieldnames
            for row in reader:
                if row["materialid"] == material_id:
                    if row["uploadedby"] == str(cookie_val["user_id"]) or user["role"] == "admin":
                        deleted = True
                        file_to_delete = row["filepath"]
                        continue
                    else:
                        return jsonify({"success": False, "error": "Cannot delete other's material"}), 403
                materials.append(row)
        
        if deleted:
            with open("materials_upload.csv", "w", newline="", encoding="utf-8") as csvfile:
                if header:
                    writer = csv.DictWriter(csvfile, fieldnames=header)
                    writer.writeheader()
                    if materials:
                        writer.writerows(materials)
            
            # Delete physical file
            if file_to_delete:
                filepath = os.path.join(app.config['UPLOAD_FOLDER'], file_to_delete)
                if os.path.exists(filepath):
                    os.remove(filepath)
            
            return jsonify({"success": True})
        else:
            return jsonify({"success": False, "error": "Material not found"}), 404
    except FileNotFoundError:
        return jsonify({"success": False, "error": "No materials found"}), 404

# ============= MEETING MINUTES APIs =============
@app.route("/api/minutes", methods=["POST"])
def create_minutes():
    """Create meeting minutes for a session"""
    tutor = identification()
    if tutor["selfid"] is None or tutor["role"] != "tutor":
        return jsonify({"success": False, "error": "Unauthorized"}), 403
    
    data = request.json
    if not data.get("sessionid") or not data.get("content"):
        return jsonify({"success": False, "error": "Missing sessionid or content"}), 400
    
    # Verify session belongs to tutor
    try:
        session_found = False
        with open("sessions.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["eventid"] == str(data.get("sessionid")) and row["tutorid"] == str(tutor["selfid"]):
                    session_found = True
                    break
        if not session_found:
            return jsonify({"success": False, "error": "Session not found or not authorized"}), 404
    except FileNotFoundError:
        return jsonify({"success": False, "error": "Sessions file not found"}), 500
    
    minutes_id = str(uuid.uuid4())
    new_minutes = {
        "minutesid": minutes_id,
        "sessionid": str(data.get("sessionid")),
        "tutorid": str(tutor["selfid"]),
        "content": data.get("content", ""),
        "attachments": data.get("attachments", ""),  # Comma-separated file paths
        "status": data.get("status", "draft"),  # draft, published
        "created_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "updated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }
    
    file_exists = os.path.exists("minutes.csv")
    with open("minutes.csv", "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=new_minutes.keys())
        if not file_exists or os.path.getsize("minutes.csv") == 0:
            writer.writeheader()
        writer.writerow(new_minutes)
    
    return jsonify({"success": True, "minutesid": minutes_id})

@app.route("/api/minutes/<sessionid>", methods=["GET"])
def get_minutes(sessionid):
    """Get meeting minutes for a session"""
    cookie_val = session_validate()
    if cookie_val is None:
        return jsonify({"success": False, "error": "Unauthorized"}), 401
    
    try:
        with open("minutes.csv", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            for row in reader:
                if row["sessionid"] == str(sessionid):
                    # Check if user is authorized (tutor or student registered for session)
                    user_id = str(cookie_val["user_id"])
                    if row["tutorid"] == user_id:
                        return jsonify({"success": True, "minutes": row})
                    
                    # Check if student is registered
                    try:
                        with open("events.csv", newline="", encoding="utf-8") as csvfile2:
                            reader2 = csv.DictReader(csvfile2)
                            for reg in reader2:
                                if reg["eventid"] == str(sessionid) and reg["userid"] == user_id:
                                    if row["status"] == "published":
                                        return jsonify({"success": True, "minutes": row})
                    except FileNotFoundError:
                        pass
                    
                    return jsonify({"success": False, "error": "Not authorized or minutes not published"}), 403
        
        return jsonify({"success": False, "error": "Minutes not found"}), 404
    except FileNotFoundError:
        return jsonify({"success": False, "error": "Minutes file not found"}), 404

@app.route("/api/minutes/<minutesid>", methods=["PUT"])
def update_minutes(minutesid):
    """Update meeting minutes"""
    tutor = identification()
    if tutor["selfid"] is None or tutor["role"] != "tutor":
        return jsonify({"success": False, "error": "Unauthorized"}), 403
    
    data = request.json
    minutes = []
    updated = False
    header = None
    
    try:
        with open("minutes.csv", "r", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            header = reader.fieldnames
            for row in reader:
                if row["minutesid"] == str(minutesid):
                    if row["tutorid"] != str(tutor["selfid"]):
                        return jsonify({"success": False, "error": "Not authorized"}), 403
                    if data.get("content"):
                        row["content"] = data.get("content")
                    if data.get("attachments"):
                        row["attachments"] = data.get("attachments")
                    if data.get("status"):
                        row["status"] = data.get("status")
                    row["updated_at"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                    updated = True
                minutes.append(row)
        
        if updated:
            with open("minutes.csv", "w", newline="", encoding="utf-8") as csvfile:
                if header:
                    writer = csv.DictWriter(csvfile, fieldnames=header)
                    writer.writeheader()
                    if minutes:
                        writer.writerows(minutes)
            return jsonify({"success": True, "message": "Minutes updated"})
        else:
            return jsonify({"success": False, "error": "Minutes not found"}), 404
    except FileNotFoundError:
        return jsonify({"success": False, "error": "Minutes file not found"}), 404

# ============= TUTOR AVAILABILITY APIs =============
@app.route("/api/availability", methods=["GET"])
def get_availability():
    """Get tutor availability slots"""
    tutor_id = request.args.get("tutor_id")
    cookie_val = session_validate()
    if cookie_val is None:
        return jsonify({"success": False, "error": "Unauthorized"}), 401
    
    # If tutor_id not provided, use current user
    if not tutor_id:
        tutor_id = str(cookie_val["user_id"])
    
    availability = []
    try:
        file_exists = os.path.exists("availability.csv")
        if file_exists:
            with open("availability.csv", newline="", encoding="utf-8") as csvfile:
                reader = csv.DictReader(csvfile)
                for row in reader:
                    if row["tutorid"] == str(tutor_id):
                        availability.append({
                            "availabilityid": row["availabilityid"],
                            "day_of_week": row["day_of_week"],  # 0-6 (Monday-Sunday)
                            "start_time": row["start_time"],  # HH:MM
                            "end_time": row["end_time"],  # HH:MM
                            "is_available": row.get("is_available", "true")
                        })
        return jsonify({"success": True, "availability": availability})
    except FileNotFoundError:
        return jsonify({"success": True, "availability": []})

@app.route("/api/availability", methods=["POST"])
def set_availability():
    """Set tutor availability slots"""
    tutor = identification()
    if tutor["selfid"] is None or tutor["role"] != "tutor":
        return jsonify({"success": False, "error": "Unauthorized"}), 403
    
    data = request.json
    if not data:
        return jsonify({"success": False, "error": "Missing request data"}), 400
    
    if not data.get("day_of_week") or not data.get("start_time") or not data.get("end_time"):
        return jsonify({"success": False, "error": "Missing required fields: day_of_week, start_time, end_time"}), 400
    
    # Validate day_of_week (0-6)
    try:
        day_of_week = int(data.get("day_of_week"))
        if day_of_week < 0 or day_of_week > 6:
            return jsonify({"success": False, "error": "day_of_week must be between 0 (Monday) and 6 (Sunday)"}), 400
    except (ValueError, TypeError):
        return jsonify({"success": False, "error": "Invalid day_of_week value"}), 400
    
    # Validate time format (HH:MM)
    import re
    time_pattern = re.compile(r'^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$')
    start_time = data.get("start_time")
    end_time = data.get("end_time")
    
    if not time_pattern.match(start_time):
        return jsonify({"success": False, "error": "Invalid start_time format. Use HH:MM (24-hour format)"}), 400
    
    if not time_pattern.match(end_time):
        return jsonify({"success": False, "error": "Invalid end_time format. Use HH:MM (24-hour format)"}), 400
    
    # Validate start_time < end_time
    start_hour, start_min = map(int, start_time.split(':'))
    end_hour, end_min = map(int, end_time.split(':'))
    start_minutes = start_hour * 60 + start_min
    end_minutes = end_hour * 60 + end_min
    
    if start_minutes >= end_minutes:
        return jsonify({"success": False, "error": "start_time must be before end_time"}), 400
    
    availability_id = str(uuid.uuid4())
    new_availability = {
        "availabilityid": availability_id,
        "tutorid": str(tutor["selfid"]),
        "day_of_week": str(day_of_week),
        "start_time": start_time,
        "end_time": end_time,
        "is_available": data.get("is_available", "true")
    }
    
    file_exists = os.path.exists("availability.csv")
    with open("availability.csv", "a", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=new_availability.keys())
        if not file_exists or os.path.getsize("availability.csv") == 0:
            writer.writeheader()
        writer.writerow(new_availability)
    
    logger.info(f"Availability set by tutor {tutor['selfid']}")
    return jsonify({"success": True, "availabilityid": availability_id})

@app.route("/api/availability/<availability_id>", methods=["DELETE"])
def delete_availability(availability_id):
    """Delete availability slot"""
    tutor = identification()
    if tutor["selfid"] is None or tutor["role"] != "tutor":
        return jsonify({"success": False, "error": "Unauthorized"}), 403
    
    try:
        availability_list = []
        deleted = False
        header = None
        
        with open("availability.csv", "r", newline="", encoding="utf-8") as csvfile:
            reader = csv.DictReader(csvfile)
            header = reader.fieldnames
            for row in reader:
                if row["availabilityid"] == str(availability_id):
                    if row["tutorid"] != str(tutor["selfid"]):
                        return jsonify({"success": False, "error": "Not authorized"}), 403
                    deleted = True
                    continue
                availability_list.append(row)
        
        if deleted:
            with open("availability.csv", "w", newline="", encoding="utf-8") as csvfile:
                if header:
                    writer = csv.DictWriter(csvfile, fieldnames=header)
                    writer.writeheader()
                    if availability_list:
                        writer.writerows(availability_list)
            return jsonify({"success": True})
        else:
            return jsonify({"success": False, "error": "Availability not found"}), 404
    except FileNotFoundError:
        return jsonify({"success": False, "error": "Availability file not found"}), 404

# ============= USER MANAGEMENT APIs (Admin Only) =============
@app.route("/api/users", methods=["GET"])
def get_all_users():
    """Get all users from data core (Admin only)"""
    user = identification()
    if user["role"] != "admin":
        return jsonify({"success": False, "error": "Admin access required"}), 403
    
    try:
        response = requests.get("http://127.0.0.1:7999/users")
        if response.status_code == 200:
            return jsonify(response.json())
        else:
            return jsonify([])
    except requests.exceptions.RequestException:
        return jsonify([])

@app.route("/api/users/<user_id>", methods=["PUT"])
def update_user(user_id):
    """Update user information (Admin only)"""
    admin = identification()
    if admin["role"] != "admin":
        return jsonify({"success": False, "error": "Admin access required"}), 403
    
    data = request.json
    
    try:
        response = requests.put(
            f"http://127.0.0.1:7999/user/{user_id}",
            json=data
        )
        if response.status_code == 200:
            return jsonify({"success": True})
        else:
            return jsonify({"success": False, "error": "Update failed"}), 400
    except requests.exceptions.RequestException:
        return jsonify({"success": False, "error": "Connection error"}), 500

@app.route("/api/users/<user_id>", methods=["DELETE"])
def delete_user(user_id):
    """Delete a user (Admin only)"""
    admin = identification()
    if admin["role"] != "admin":
        return jsonify({"success": False, "error": "Admin access required"}), 403
    
    try:
        response = requests.delete(f"http://127.0.0.1:7999/user/{user_id}")
        if response.status_code == 200:
            return jsonify({"success": True})
        else:
            return jsonify({"success": False, "error": "Delete failed"}), 400
    except requests.exceptions.RequestException:
        return jsonify({"success": False, "error": "Connection error"}), 500

if __name__ == "__main__":
    # Use environment variable for debug mode in production
    debug_mode = os.getenv('FLASK_DEBUG', 'false').lower() == 'true'
    app.run(debug=debug_mode, port=8080)