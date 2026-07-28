from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import threading
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

from fastapi import BackgroundTasks, Depends, FastAPI, Header, HTTPException
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from openpyxl import Workbook
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation
from pydantic import BaseModel, Field


ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
RECORDS_DIR = ROOT / "records"
DATA_FILE = DATA_DIR / "app_data.json"
SECRET_FILE = DATA_DIR / ".app_secret"
VAPID_FILE = DATA_DIR / ".vapid_keys.json"
WORKBOOK_FILE = RECORDS_DIR / "Valour_HUB_Records.xlsx"
LOCK = threading.RLock()
TOKEN_TTL = timedelta(days=14)
PBKDF2_ITERATIONS = 210_000

LOGIN_ACCOUNTS = {
    "aswinsai_valour-001": {"userId": "u-admin-001", "name": "Aswinsai", "roleKey": "admin", "role": "Administrator", "email": "aswinsai@valourdigital.com"},
    "manikandan_valour-002": {"userId": "u-admin-002", "name": "Manikandan", "roleKey": "admin", "role": "Administrator", "email": "manikandan@valourdigital.com"},
    "rifafathima_valour-003": {"userId": "u-admin-003", "name": "Rifafathima", "roleKey": "admin", "role": "Administrator", "email": "rifafathima@valourdigital.com"},
    "uk_valour-004": {"userId": "u-employee-004", "name": "UK", "roleKey": "employee", "role": "Employee", "email": "uk@valourdigital.com"},
}

GREEN = "8ECB12"
GREEN_DARK = "527B08"
INK = "162013"
MUTED = "667064"
PALE = "EFF6E5"
WHITE = "FFFFFF"
RED = "E45858"
AMBER = "E9A323"
BLUE = "4389E6"
LINE = "DCE6D2"

app = FastAPI(
    title="Valour HUB API",
    version="2.0.0",
    description="Shared agency data, notifications, secure records, and Excel synchronization for Valour HUB.",
)


class LoginBody(BaseModel):
    username: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=1, max_length=200)


class ResetPasswordBody(BaseModel):
    username: str = Field(min_length=1, max_length=80)
    recovery: str = Field(min_length=1, max_length=160)
    password: str = Field(min_length=4, max_length=200)


class AttendanceBody(BaseModel):
    type: str
    timestamp: str
    latitude: float | None = None
    longitude: float | None = None
    accuracy: float | None = None
    locationLabel: str = ""


class TaskCreateBody(BaseModel):
    title: str = Field(min_length=1, max_length=180)
    description: str = Field(default="", max_length=4000)
    assigneeUsername: str = Field(min_length=1, max_length=80)
    clientId: str = ""
    clientName: str = ""
    dueDate: str = ""
    priority: str = "Normal"
    status: str = "To Do"


class TaskUpdateBody(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=180)
    description: str | None = Field(default=None, max_length=4000)
    assigneeUsername: str | None = Field(default=None, max_length=80)
    assigneeId: str | None = None
    clientId: str | None = None
    clientName: str | None = None
    dueDate: str | None = None
    priority: str | None = None
    status: str | None = None


class TaskCommentBody(BaseModel):
    message: str = Field(min_length=1, max_length=1200)


class UserCreateBody(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    username: str = Field(min_length=1, max_length=80)
    password: str = Field(min_length=4, max_length=200)
    roleKey: str = "employee"
    email: str = Field(default="", max_length=160)


class ProfileBody(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    username: str = Field(min_length=1, max_length=80)
    email: str = Field(default="", max_length=160)
    phone: str = Field(default="", max_length=40)
    dob: str = Field(default="", max_length=20)
    password: str = Field(default="", max_length=200)
    photo: str = Field(default="", max_length=2_500_000)


class ClientBody(BaseModel):
    name: str = Field(min_length=1, max_length=140)


class PlannerBody(BaseModel):
    clientId: str
    date: str
    work: str = Field(min_length=1, max_length=600)


class PlannerDeleteBody(BaseModel):
    clientId: str
    date: str
    index: int = Field(ge=0)


class PushSubscriptionBody(BaseModel):
    subscription: dict[str, Any]


class NotificationReadBody(BaseModel):
    ids: list[str] = []


class HubRecordBody(BaseModel):
    payload: dict[str, Any]


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def slug_initials(value: str) -> str:
    pieces = [part for part in value.strip().split() if part]
    return "".join(part[0].upper() for part in pieces[:2]) or "VH"


def default_hub_records(created: str) -> dict[str, list[dict[str, Any]]]:
    return {
        "leaves": [],
        "selfTasks": [],
        "notes": [],
        "contentItems": [],
        "approvals": [],
        "ideas": [],
        "meetings": [],
        "announcements": [],
        "files": [],
        "assets": [],
        "sops": [],
        "credentials": [],
        "finance": [],
        "driveLinks": [],
    }


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, PBKDF2_ITERATIONS
    )
    return (
        f"pbkdf2_sha256${PBKDF2_ITERATIONS}$"
        f"{base64.urlsafe_b64encode(salt).decode().rstrip('=')}$"
        f"{base64.urlsafe_b64encode(digest).decode().rstrip('=')}"
    )


def verify_password(password: str, encoded: str) -> bool:
    try:
        algorithm, iterations, salt_text, digest_text = encoded.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        salt = base64.urlsafe_b64decode(salt_text + "=" * (-len(salt_text) % 4))
        expected = base64.urlsafe_b64decode(
            digest_text + "=" * (-len(digest_text) % 4)
        )
        actual = hashlib.pbkdf2_hmac(
            "sha256", password.encode("utf-8"), salt, int(iterations)
        )
        return hmac.compare_digest(actual, expected)
    except (TypeError, ValueError):
        return False


def default_store() -> dict[str, Any]:
    created = now_iso()

    def seed_user(
        user_id: str,
        username: str,
        role_key: str,
        role: str,
        name: str,
        email: str,
    ) -> dict[str, Any]:
        return {
            "id": user_id,
            "username": username,
            "passwordHash": hash_password("1234"),
            "passwordChangedAt": created,
            "roleKey": role_key,
            "role": role,
            "name": name,
            "initials": slug_initials(name),
            "email": email,
            "phone": "",
            "dob": "",
            "photo": "",
            "attendance": [],
            "createdAt": created,
        }

    return {
        "version": 2,
        "updatedAt": created,
        "users": [
            seed_user(
                "u-admin-001",
                "Aswinsai_Valour-001",
                "admin",
                "Administrator",
                "Aswinsai",
                "aswinsai@valourdigital.com",
            ),
            seed_user(
                "u-admin-002",
                "Manikandan_Valour-002",
                "admin",
                "Administrator",
                "Manikandan",
                "manikandan@valourdigital.com",
            ),
            seed_user(
                "u-admin-003",
                "Rifafathima_Valour-003",
                "admin",
                "Administrator",
                "Rifafathima",
                "rifafathima@valourdigital.com",
            ),
            seed_user(
                "u-employee-004",
                "UK_Valour-004",
                "employee",
                "Employee",
                "UK",
                "uk@valourdigital.com",
            ),
        ],
        "tasks": [],
        "clients": [],
        "workspace": [],
        "notifications": [],
        "pushSubscriptions": {},
        "audit": [],
        "hub": default_hub_records(created),
    }


def load_store() -> dict[str, Any]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not DATA_FILE.exists():
        store = default_store()
        save_store(store, "Initial company records created")
        return store
    try:
        store = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise RuntimeError(f"Unable to read {DATA_FILE}: {exc}") from exc
    store.setdefault("notifications", [])
    store.setdefault("pushSubscriptions", {})
    store.setdefault("audit", [])
    store.setdefault("hub", default_hub_records(now_iso()))
    store.setdefault("clients", [])
    store.setdefault("tasks", [])
    store.setdefault("workspace", [])

    target_users = [
        ("u-admin-001", "Aswinsai_Valour-001", "admin", "Administrator", "Aswinsai", "aswinsai@valourdigital.com"),
        ("u-admin-002", "Manikandan_Valour-002", "admin", "Administrator", "Manikandan", "manikandan@valourdigital.com"),
        ("u-admin-003", "Rifafathima_Valour-003", "admin", "Administrator", "Rifafathima", "rifafathima@valourdigital.com"),
        ("u-employee-004", "UK_Valour-004", "employee", "Employee", "UK", "uk@valourdigital.com"),
    ]

    def _contains_seed(value: Any) -> bool:
        text = json.dumps(value, ensure_ascii=True).lower()
        return any(
            marker in text
            for marker in (
                "jio india foundation",
                "glow wipes",
                "aura tech",
                "madras magic",
                "horn and homes",
                "aalh page",
                "g-o india foundation",
                "welcome to valour hub",
                "sample employee",
                "campaign hooks",
                "learn google ads",
                "aswinsai_valour-001",
                "manikandan_valour-002",
                "rifafathima_valour-003",
                "uk_valour-004",
            )
        )

    existing_usernames = {item.get("username", "").strip().lower() for item in store.get("users", [])}
    target_usernames = {username.lower() for _, username, _, _, _, _ in target_users}
    existing_map = {
        item.get("username", "").strip().lower(): item
        for item in store.get("users", [])
    }
    hashes_invalid = any(
        not str(existing_map.get(username.lower(), {}).get("passwordHash", "")).startswith("pbkdf2_sha256$")
        for _, username, *_ in target_users
    )
    reset_needed = (
        _contains_seed(store.get("clients"))
        or _contains_seed(store.get("tasks"))
        or _contains_seed(store.get("hub"))
        or not target_usernames.issubset(existing_usernames)
        or hashes_invalid
    )

    if reset_needed:
        store["clients"] = []
        store["tasks"] = []
        store["workspace"] = []
        store["hub"] = default_hub_records(now_iso())
        store["notifications"] = []
        store["audit"] = []
        created = now_iso()
        store["users"] = [
            {
                "id": user_id,
                "username": username,
                "passwordHash": hash_password("1234"),
                "passwordChangedAt": created,
                "roleKey": role_key,
                "role": role,
                "name": name,
                "initials": slug_initials(name),
                "email": email,
                "phone": "",
                "dob": "",
                "photo": "",
                "attendance": [],
                "createdAt": created,
            }
            for user_id, username, role_key, role, name, email in target_users
        ]

    missing_users = [*target_users]
    for user_id, username, role_key, role, name, email in missing_users:
        if username.lower() in existing_usernames and str(existing_map.get(username.lower(), {}).get("passwordHash", "")).startswith("pbkdf2_sha256$"):
            continue
        created = now_iso()
        store["users"] = [item for item in store.get("users", []) if item.get("username", "").strip().lower() != username.lower()]
        store["users"].append(
            {
                "id": user_id,
                "username": username,
                "passwordHash": hash_password("1234"),
                "passwordChangedAt": created,
                "roleKey": role_key,
                "role": role,
                "name": name,
                "initials": slug_initials(name),
                "email": email,
                "phone": "",
                "dob": "",
                "photo": "",
                "attendance": [],
                "createdAt": created,
            }
        )
    store["version"] = 2
    return store


def write_json(store: dict[str, Any]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    temporary = DATA_FILE.with_suffix(".tmp")
    temporary.write_text(
        json.dumps(store, indent=2, ensure_ascii=True), encoding="utf-8"
    )
    temporary.replace(DATA_FILE)


def add_audit(
    store: dict[str, Any], actor_id: str, action: str, detail: str
) -> None:
    store.setdefault("audit", []).append(
        {
            "id": f"audit-{secrets.token_hex(8)}",
            "timestamp": now_iso(),
            "actorId": actor_id,
            "action": action,
            "detail": detail,
        }
    )
    store["audit"] = store["audit"][-2000:]


def style_sheet(sheet, widths: list[int]) -> None:
    sheet.sheet_view.showGridLines = False
    sheet.freeze_panes = "A2"
    sheet.auto_filter.ref = sheet.dimensions
    for index, width in enumerate(widths, start=1):
        sheet.column_dimensions[chr(64 + index)].width = width
    for cell in sheet[1]:
        cell.fill = PatternFill("solid", fgColor=GREEN_DARK)
        cell.font = Font(name="Aptos", size=10, bold=True, color=WHITE)
        cell.alignment = Alignment(vertical="center")
    sheet.row_dimensions[1].height = 28
    thin = Side(style="thin", color=LINE)
    for row in sheet.iter_rows(min_row=2):
        for cell in row:
            cell.font = Font(name="Aptos", size=10, color=INK)
            cell.alignment = Alignment(vertical="top", wrap_text=True)
            cell.border = Border(bottom=thin)
        row[0].fill = PatternFill("solid", fgColor=PALE)


def sync_workbook(store: dict[str, Any]) -> None:
    RECORDS_DIR.mkdir(parents=True, exist_ok=True)
    workbook = Workbook()
    workbook.remove(workbook.active)
    workbook.properties.title = "Valour HUB Records"
    workbook.properties.subject = "Users, attendance, tasks, clients, and planner records"
    workbook.properties.creator = "Valour HUB"

    users_sheet = workbook.create_sheet("Employees")
    users_sheet.append(
        [
            "Employee ID",
            "Name",
            "Username",
            "Role",
            "Email",
            "Phone",
            "Date of Birth",
            "Profile Photo",
            "Password Hash",
            "Password Last Changed",
            "Created",
        ]
    )
    for user in store["users"]:
        users_sheet.append(
            [
                user["id"],
                user["name"],
                user["username"],
                user["role"],
                user.get("email", ""),
                user.get("phone", ""),
                user.get("dob", ""),
                "Uploaded" if user.get("photo") else "Not uploaded",
                user.get("passwordHash", ""),
                user.get("passwordChangedAt", ""),
                user.get("createdAt", ""),
            ]
    )
    style_sheet(users_sheet, [18, 24, 20, 20, 32, 18, 16, 16, 48, 24, 24])

    credentials_sheet = workbook.create_sheet("Login Credentials")
    credentials_sheet.append(
        [
            "Employee ID",
            "Name",
            "Username",
            "Role",
            "Email",
            "Password Hash",
            "Password Last Changed",
            "Attendance Count",
        ]
    )
    for user in store["users"]:
        credentials_sheet.append(
            [
                user["id"],
                user["name"],
                user["username"],
                user["role"],
                user.get("email", ""),
                user.get("passwordHash", ""),
                user.get("passwordChangedAt", ""),
                len(user.get("attendance", [])),
            ]
        )
    style_sheet(credentials_sheet, [18, 24, 20, 20, 32, 48, 24, 18])

    attendance_sheet = workbook.create_sheet("Attendance")
    attendance_sheet.append(
        [
            "Record ID",
            "Employee ID",
            "Employee",
            "Type",
            "Date",
            "Time",
            "Timestamp",
            "Latitude",
            "Longitude",
            "Accuracy (m)",
            "Location",
        ]
    )
    for user in store["users"]:
        for record in user.get("attendance", []):
            timestamp = record.get("timestamp", "")
            attendance_sheet.append(
                [
                    record.get("id", ""),
                    user["id"],
                    user["name"],
                    record.get("type", ""),
                    record.get("dateKey", ""),
                    record.get("time", ""),
                    timestamp,
                    record.get("latitude"),
                    record.get("longitude"),
                    record.get("accuracy"),
                    record.get("location", ""),
                ]
            )
    style_sheet(attendance_sheet, [24, 18, 24, 14, 14, 14, 28, 14, 14, 14, 42])

    tasks_sheet = workbook.create_sheet("Tasks")
    tasks_sheet.append(
        [
            "Task ID",
            "Task",
            "Description",
            "Assignee ID",
            "Assignee",
            "Assigned By",
            "Due Date",
            "Priority",
            "Status",
            "Created",
            "Updated",
        ]
    )
    users_by_id = {user["id"]: user["name"] for user in store["users"]}
    for task in store["tasks"]:
        tasks_sheet.append(
            [
                task.get("id", ""),
                task.get("title", ""),
                task.get("description", ""),
                task.get("assigneeId", ""),
                users_by_id.get(task.get("assigneeId"), "Unknown"),
                users_by_id.get(task.get("assignedById"), "Unknown"),
                task.get("dueDate", ""),
                task.get("priority", ""),
                task.get("status", ""),
                task.get("createdAt", ""),
                task.get("updatedAt", ""),
            ]
        )
    style_sheet(tasks_sheet, [24, 30, 44, 18, 24, 24, 15, 14, 16, 25, 25])
    priority_validation = DataValidation(
        type="list", formula1='"Low,Normal,High,Urgent"', allow_blank=False
    )
    status_validation = DataValidation(
        type="list",
        formula1='"To Do,In Progress,Review,Completed"',
        allow_blank=False,
    )
    tasks_sheet.add_data_validation(priority_validation)
    tasks_sheet.add_data_validation(status_validation)
    priority_validation.add("H2:H2000")
    status_validation.add("I2:I2000")
    tasks_sheet.conditional_formatting.add(
        "I2:I2000",
        FormulaRule(
            formula=['$I2="Completed"'],
            fill=PatternFill("solid", fgColor="DFF2B9"),
        ),
    )
    tasks_sheet.conditional_formatting.add(
        "I2:I2000",
        FormulaRule(
            formula=['$I2="Review"'],
            fill=PatternFill("solid", fgColor="DDEBFC"),
        ),
    )

    comments_sheet = workbook.create_sheet("Task Comments")
    comments_sheet.append(
        ["Comment ID", "Task ID", "Author ID", "Author", "Comment", "Created"]
    )
    for task in store["tasks"]:
        for comment in task.get("comments", []):
            comments_sheet.append(
                [
                    comment.get("id", ""),
                    task.get("id", ""),
                    comment.get("authorId", ""),
                    users_by_id.get(comment.get("authorId"), "Unknown"),
                    comment.get("message", ""),
                    comment.get("createdAt", ""),
                ]
            )
    style_sheet(comments_sheet, [24, 24, 18, 24, 60, 25])

    clients_sheet = workbook.create_sheet("Clients")
    clients_sheet.append(["Client ID", "Client", "Initials", "Planned Items"])
    for client in store["clients"]:
        planned_count = sum(
            len(items) for items in client.get("calendar", {}).values()
        )
        clients_sheet.append(
            [client["id"], client["name"], client.get("initials", ""), planned_count]
        )
    style_sheet(clients_sheet, [24, 32, 12, 16])

    planner_sheet = workbook.create_sheet("Client Planner")
    planner_sheet.append(
        ["Client ID", "Client", "Date", "Work / Reminder", "Status"]
    )
    for client in store["clients"]:
        for date_key, works in client.get("calendar", {}).items():
            for work in works:
                planner_sheet.append(
                    [client["id"], client["name"], date_key, work, "Pending"]
                )
    style_sheet(planner_sheet, [24, 32, 15, 60, 16])

    hub = store.get("hub", {})

    leave_sheet = workbook.create_sheet("Leave Requests")
    leave_sheet.append(
        ["Request ID", "Employee", "Type", "From", "To", "Reason", "Status", "Created"]
    )
    for item in hub.get("leaves", []):
        leave_sheet.append(
            [
                item.get("id", ""),
                item.get("employeeName", users_by_id.get(item.get("ownerId"), "")),
                item.get("type", ""),
                item.get("fromDate", ""),
                item.get("toDate", ""),
                item.get("reason", ""),
                item.get("status", ""),
                item.get("createdAt", ""),
            ]
        )
    style_sheet(leave_sheet, [24, 28, 16, 15, 15, 48, 16, 24])

    content_sheet = workbook.create_sheet("Content Scheduler")
    content_sheet.append(
        ["Item ID", "Client", "Date", "Platform", "Type", "Title", "Creative", "Approval", "Posting", "Priority"]
    )
    for item in hub.get("contentItems", []):
        content_sheet.append(
            [
                item.get("id", ""),
                item.get("client", ""),
                item.get("date", ""),
                item.get("platform", ""),
                item.get("type", ""),
                item.get("title", ""),
                item.get("creativeStatus", ""),
                item.get("approvalStatus", ""),
                item.get("postingStatus", ""),
                item.get("priority", ""),
            ]
        )
    style_sheet(content_sheet, [24, 30, 15, 18, 18, 44, 18, 18, 18, 14])

    approvals_sheet = workbook.create_sheet("Approvals")
    approvals_sheet.append(["Approval ID", "Type", "Title", "Requester", "Status", "Created"])
    for item in hub.get("approvals", []):
        approvals_sheet.append(
            [item.get("id", ""), item.get("type", ""), item.get("title", ""), item.get("requester", ""), item.get("status", ""), item.get("createdAt", "")]
        )
    style_sheet(approvals_sheet, [24, 18, 48, 24, 16, 24])

    meetings_sheet = workbook.create_sheet("Meetings")
    meetings_sheet.append(["Meeting ID", "Title", "Date", "Time", "Attendees", "Agenda", "Status"])
    for item in hub.get("meetings", []):
        meetings_sheet.append(
            [item.get("id", ""), item.get("title", ""), item.get("date", ""), item.get("time", ""), item.get("attendees", ""), item.get("agenda", ""), item.get("status", "")]
        )
    style_sheet(meetings_sheet, [24, 36, 15, 12, 40, 52, 16])

    finance_sheet = workbook.create_sheet("Finance")
    finance_sheet.append(["Record ID", "Type", "Title", "Amount", "Status", "Due Date"])
    for item in hub.get("finance", []):
        finance_sheet.append(
            [item.get("id", ""), item.get("type", ""), item.get("title", ""), item.get("amount", 0), item.get("status", ""), item.get("dueDate", "")]
        )
    style_sheet(finance_sheet, [24, 16, 46, 18, 16, 15])

    drive_sheet = workbook.create_sheet("Drive Manager")
    drive_sheet.append(["Link ID", "Name", "Link", "Created"])
    for item in hub.get("driveLinks", []):
        drive_sheet.append(
            [item.get("id", ""), item.get("name", ""), item.get("link", ""), item.get("createdAt", "")]
        )
    style_sheet(drive_sheet, [24, 36, 80, 24])

    audit_sheet = workbook.create_sheet("Audit Log")
    audit_sheet.append(["Audit ID", "Timestamp", "Actor", "Action", "Details"])
    for item in store.get("audit", []):
        audit_sheet.append(
            [
                item.get("id", ""),
                item.get("timestamp", ""),
                users_by_id.get(item.get("actorId"), item.get("actorId", "System")),
                item.get("action", ""),
                item.get("detail", ""),
            ]
        )
    style_sheet(audit_sheet, [24, 25, 24, 24, 64])

    summary = workbook.create_sheet("Summary", 0)
    summary.sheet_view.showGridLines = False
    summary.merge_cells("A1:F2")
    summary["A1"] = "VALOUR HUB RECORDS"
    summary["A1"].font = Font(name="Aptos Display", size=22, bold=True, color=WHITE)
    summary["A1"].fill = PatternFill("solid", fgColor=GREEN_DARK)
    summary["A1"].alignment = Alignment(vertical="center")
    summary.row_dimensions[1].height = 28
    summary.row_dimensions[2].height = 16
    summary["A4"] = "Live company data"
    summary["A4"].font = Font(name="Aptos Display", size=15, bold=True, color=INK)
    summary["A6"] = "Employees"
    summary["C6"] = "Tasks"
    summary["E6"] = "Attendance records"
    summary["A7"] = len(store["users"])
    summary["C7"] = len(store["tasks"])
    summary["E7"] = sum(
        len(user.get("attendance", [])) for user in store["users"]
    )
    for cell in ["A6", "C6", "E6"]:
        summary[cell].font = Font(name="Aptos", size=10, bold=True, color=MUTED)
    for cell in ["A7", "C7", "E7"]:
        summary[cell].font = Font(
            name="Aptos Display", size=24, bold=True, color=GREEN_DARK
        )
        summary[cell].fill = PatternFill("solid", fgColor=PALE)
    summary["A10"] = "Last synchronized"
    summary["C10"] = store.get("updatedAt", "")
    summary["A12"] = "Security"
    summary["C12"] = (
        "Passwords are stored as one-way PBKDF2 hashes. Actual passwords are never "
        "displayed in this workbook."
    )
    summary["C12"].alignment = Alignment(wrap_text=True, vertical="top")
    summary.column_dimensions["A"].width = 22
    summary.column_dimensions["B"].width = 4
    summary.column_dimensions["C"].width = 28
    summary.column_dimensions["D"].width = 4
    summary.column_dimensions["E"].width = 24
    summary.column_dimensions["F"].width = 4
    summary.row_dimensions[12].height = 42

    workbook.save(WORKBOOK_FILE)


def save_store(store: dict[str, Any], audit_detail: str | None = None) -> None:
    with LOCK:
        store["updatedAt"] = now_iso()
        if audit_detail:
            add_audit(store, "system", "SYSTEM", audit_detail)
        write_json(store)
        sync_workbook(store)


def get_store() -> dict[str, Any]:
    with LOCK:
        return load_store()


def app_secret() -> bytes:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not SECRET_FILE.exists():
        SECRET_FILE.write_text(secrets.token_urlsafe(48), encoding="ascii")
    return SECRET_FILE.read_text(encoding="ascii").strip().encode("ascii")


def vault_cipher():
    from cryptography.fernet import Fernet

    key = base64.urlsafe_b64encode(hashlib.sha256(app_secret()).digest())
    return Fernet(key)


def encrypt_vault_secret(value: str) -> str:
    if not value:
        return ""
    return vault_cipher().encrypt(value.encode("utf-8")).decode("ascii")


def decrypt_vault_secret(value: str) -> str:
    if not value:
        return ""
    try:
        return vault_cipher().decrypt(value.encode("ascii")).decode("utf-8")
    except Exception:
        return "Protected in vault"


def encode_token(user_id: str) -> str:
    payload = {
        "uid": user_id,
        "exp": int((datetime.now(timezone.utc) + TOKEN_TTL).timestamp()),
    }
    raw = base64.urlsafe_b64encode(
        json.dumps(payload, separators=(",", ":")).encode("utf-8")
    ).decode("ascii").rstrip("=")
    signature = hmac.new(app_secret(), raw.encode("ascii"), hashlib.sha256).digest()
    encoded_signature = base64.urlsafe_b64encode(signature).decode("ascii").rstrip("=")
    return f"{raw}.{encoded_signature}"


def decode_token(token: str) -> str:
    try:
        raw, signature = token.split(".", 1)
        expected = hmac.new(
            app_secret(), raw.encode("ascii"), hashlib.sha256
        ).digest()
        actual = base64.urlsafe_b64decode(signature + "=" * (-len(signature) % 4))
        if not hmac.compare_digest(actual, expected):
            raise ValueError("Bad signature")
        payload = json.loads(
            base64.urlsafe_b64decode(raw + "=" * (-len(raw) % 4))
        )
        if int(payload["exp"]) < int(datetime.now(timezone.utc).timestamp()):
            raise ValueError("Expired")
        return str(payload["uid"])
    except (ValueError, KeyError, TypeError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=401, detail="Session is invalid or expired") from exc


def current_user(authorization: str | None = Header(default=None)) -> dict[str, Any]:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Please log in")
    user_id = decode_token(authorization.split(" ", 1)[1].strip())
    store = get_store()
    user = next((item for item in store["users"] if item["id"] == user_id), None)
    if not user:
        raise HTTPException(status_code=401, detail="User no longer exists")
    return user


def public_user(user: dict[str, Any], include_private: bool) -> dict[str, Any]:
    output = {
        key: value
        for key, value in user.items()
        if key not in {"passwordHash", "passwordChangedAt"}
    }
    if not include_private:
        output["email"] = ""
        output["phone"] = ""
        output["dob"] = ""
        output["attendance"] = []
    return output


def public_state(store: dict[str, Any], viewer: dict[str, Any]) -> dict[str, Any]:
    leadership = viewer["roleKey"] in {"admin", "manager", "founder", "cofounder", "md"}
    users = [
        public_user(
            member,
            include_private=leadership or member["id"] == viewer["id"],
        )
        for member in store["users"]
    ]
    if leadership:
        tasks = store["tasks"]
    else:
        tasks = [
            task for task in store["tasks"] if task.get("assigneeId") == viewer["id"]
        ]
    clients = json.loads(json.dumps(store["clients"]))
    if not leadership:
        for client in clients:
            client["calendar"] = {}
    source_hub = store.get("hub", {})
    personal_collections = {"notes", "selfTasks", "files"}
    leadership_collections = {
        "contentItems",
        "approvals",
        "ideas",
        "sops",
        "credentials",
        "finance",
        "driveLinks",
    }
    hub: dict[str, list[dict[str, Any]]] = {}
    for collection, records in source_hub.items():
        copied = json.loads(json.dumps(records))
        if collection in personal_collections:
            copied = [item for item in copied if item.get("ownerId") == viewer["id"]]
        elif collection == "leaves" and not leadership:
            copied = [item for item in copied if item.get("ownerId") == viewer["id"]]
        elif collection in leadership_collections and not leadership:
            copied = []
        if collection == "credentials":
            if viewer.get("roleKey") == "manager":
                copied = [item for item in copied if item.get("accessLevel") != "Administrators"]
            for item in copied:
                encrypted = item.pop("secretEncrypted", "")
                item["secret"] = decrypt_vault_secret(encrypted)
        hub[collection] = copied
    return {
        "users": users,
        "tasks": tasks,
        "clients": clients,
        "workspace": store["workspace"],
        "notifications": [
            item
            for item in store.get("notifications", [])[-100:]
            if item.get("userId") == viewer["id"]
        ],
        "hub": hub,
        "updatedAt": store.get("updatedAt", ""),
    }


def response_for(store: dict[str, Any], viewer_id: str) -> dict[str, Any]:
    viewer = next(user for user in store["users"] if user["id"] == viewer_id)
    return {
        "ok": True,
        "user": public_user(viewer, True),
        "data": public_state(store, viewer),
    }


def ensure_role(user: dict[str, Any], *roles: str) -> None:
    if user["roleKey"] not in roles:
        raise HTTPException(status_code=403, detail="This action is not allowed")


def assignment_allowed(
    actor: dict[str, Any], assignee: dict[str, Any]
) -> bool:
    if actor["roleKey"] in {"admin", "md"}:
        return True
    if actor["roleKey"] == "manager":
        return assignee["roleKey"] in {"employee", "manager"}
    if actor["roleKey"] == "founder":
        return assignee["roleKey"] in {"cofounder", "md"}
    if actor["roleKey"] == "cofounder":
        return assignee["roleKey"] in {"founder", "md"}
    return False


def create_notification(
    store: dict[str, Any],
    user_id: str,
    title: str,
    message: str,
    task_id: str = "",
) -> dict[str, Any]:
    item = {
        "id": f"notification-{secrets.token_hex(8)}",
        "userId": user_id,
        "title": title,
        "message": message,
        "taskId": task_id,
        "createdAt": now_iso(),
        "read": False,
    }
    store.setdefault("notifications", []).append(item)
    store["notifications"] = store["notifications"][-3000:]
    return item


def get_vapid_keys() -> dict[str, str]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if VAPID_FILE.exists():
        return json.loads(VAPID_FILE.read_text(encoding="utf-8"))
    try:
        from cryptography.hazmat.primitives.asymmetric import ec
    except ImportError:
        return {"private": "", "public": ""}
    private_key = ec.generate_private_key(ec.SECP256R1())
    numbers = private_key.private_numbers()
    private_bytes = numbers.private_value.to_bytes(32, "big")
    public_numbers = numbers.public_numbers
    public_bytes = (
        b"\x04"
        + public_numbers.x.to_bytes(32, "big")
        + public_numbers.y.to_bytes(32, "big")
    )
    keys = {
        "private": base64.urlsafe_b64encode(private_bytes).decode().rstrip("="),
        "public": base64.urlsafe_b64encode(public_bytes).decode().rstrip("="),
    }
    VAPID_FILE.write_text(json.dumps(keys, indent=2), encoding="utf-8")
    return keys


def deliver_push(user_id: str, notification: dict[str, Any]) -> None:
    try:
        from pywebpush import WebPushException, webpush
    except ImportError:
        return
    store = get_store()
    subscriptions = store.get("pushSubscriptions", {}).get(user_id, [])
    keys = get_vapid_keys()
    if not keys.get("private"):
        return
    stale: list[str] = []
    for subscription in subscriptions:
        try:
            webpush(
                subscription_info=subscription,
                data=json.dumps(
                    {
                        "title": notification["title"],
                        "body": notification["message"],
                        "taskId": notification.get("taskId", ""),
                        "url": "/",
                    }
                ),
                vapid_private_key=keys["private"],
                vapid_claims={"sub": "mailto:notifications@valourdigital.com"},
                timeout=8,
            )
        except WebPushException as exc:
            status_code = getattr(getattr(exc, "response", None), "status_code", 0)
            if status_code in {404, 410}:
                stale.append(subscription.get("endpoint", ""))
    if stale:
        with LOCK:
            latest = load_store()
            existing = latest.get("pushSubscriptions", {}).get(user_id, [])
            latest["pushSubscriptions"][user_id] = [
                item for item in existing if item.get("endpoint") not in stale
            ]
            save_store(latest)


@app.get("/api/health")
def health() -> dict[str, Any]:
    store = get_store()
    return {
        "ok": True,
        "service": "Valour HUB",
        "updatedAt": store.get("updatedAt"),
        "workbook": WORKBOOK_FILE.name,
    }


@app.post("/api/auth/reset-password")
def reset_password(body: ResetPasswordBody) -> dict[str, bool]:
    store = get_store()
    user = next(
        (
            item
            for item in store["users"]
            if item["username"].strip().lower() == body.username.strip().lower()
        ),
        None,
    )
    recovery = body.recovery.strip().lower()
    if not user or recovery not in {
        user.get("email", "").strip().lower(),
        user.get("phone", "").strip().lower(),
    }:
        raise HTTPException(status_code=400, detail="Recovery information does not match")
    user["passwordHash"] = hash_password(body.password)
    user["passwordChangedAt"] = now_iso()
    add_audit(store, user["id"], "PASSWORD_RESET", "Password changed by recovery")
    save_store(store)
    return {"ok": True}


@app.get("/api/state")
def state_endpoint(user: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    return response_for(get_store(), user["id"])


@app.post("/api/attendance")
def attendance(
    body: AttendanceBody, user: dict[str, Any] = Depends(current_user)
) -> dict[str, Any]:
    if body.type not in {"checkin", "checkout"}:
        raise HTTPException(status_code=400, detail="Attendance type is invalid")
    try:
        moment = datetime.fromisoformat(body.timestamp.replace("Z", "+00:00"))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Timestamp is invalid") from exc
    store = get_store()
    member = next(item for item in store["users"] if item["id"] == user["id"])
    local_moment = moment.astimezone()
    location = body.locationLabel.strip()
    if not location and body.latitude is not None and body.longitude is not None:
        location = f"{body.latitude:.5f}, {body.longitude:.5f}"
    record = {
        "id": f"attendance-{secrets.token_hex(8)}",
        "type": body.type,
        "dateKey": local_moment.strftime("%Y-%m-%d"),
        "date": local_moment.strftime("%d %b %Y"),
        "time": local_moment.strftime("%I:%M %p"),
        "timestamp": moment.astimezone(timezone.utc).isoformat(),
        "latitude": body.latitude,
        "longitude": body.longitude,
        "accuracy": body.accuracy,
        "location": location or "Location unavailable",
    }
    member.setdefault("attendance", []).append(record)
    add_audit(
        store,
        user["id"],
        "ATTENDANCE",
        f"{body.type} at {record['location']}",
    )
    save_store(store)
    return response_for(store, user["id"])


@app.post("/api/tasks")
def create_task(
    body: TaskCreateBody,
    background_tasks: BackgroundTasks,
    user: dict[str, Any] = Depends(current_user),
) -> dict[str, Any]:
    ensure_role(user, "admin", "manager", "founder", "cofounder", "md")
    if body.priority not in {"Low", "Normal", "High", "Urgent"}:
        raise HTTPException(status_code=400, detail="Priority is invalid")
    if body.status not in {"To Do", "In Progress", "Review"}:
        raise HTTPException(status_code=400, detail="Status is invalid")
    store = get_store()
    assignee = next(
        (
            item
            for item in store["users"]
            if item["username"].strip().lower()
            == body.assigneeUsername.strip().lower()
        ),
        None,
    )
    if not assignee:
        raise HTTPException(status_code=404, detail="Employee username was not found")
    actor = next(item for item in store["users"] if item["id"] == user["id"])
    if not assignment_allowed(actor, assignee):
        raise HTTPException(
            status_code=403, detail="This assignment is not allowed by the hierarchy"
        )
    task = {
        "id": f"task-{secrets.token_hex(8)}",
        "title": body.title.strip(),
        "description": body.description.strip(),
        "assigneeId": assignee["id"],
        "assigneeUsername": assignee["username"],
        "assignedById": actor["id"],
        "clientId": body.clientId.strip(),
        "clientName": body.clientName.strip(),
        "dueDate": body.dueDate,
        "priority": body.priority,
        "status": body.status,
        "comments": [],
        "createdAt": now_iso(),
        "updatedAt": now_iso(),
    }
    store["tasks"].insert(0, task)
    notification = create_notification(
        store,
        assignee["id"],
        "New task assigned",
        f"{actor['name']} assigned: {task['title']}",
        task["id"],
    )
    add_audit(
        store,
        actor["id"],
        "TASK_ASSIGNED",
        f"{task['title']} assigned to {assignee['name']}",
    )
    save_store(store)
    background_tasks.add_task(deliver_push, assignee["id"], notification)
    return response_for(store, actor["id"])


@app.patch("/api/tasks/{task_id}")
def update_task(
    task_id: str,
    body: TaskUpdateBody,
    background_tasks: BackgroundTasks,
    user: dict[str, Any] = Depends(current_user),
) -> dict[str, Any]:
    if body.status is not None and body.status not in {"To Do", "In Progress", "Review", "Completed"}:
        raise HTTPException(status_code=400, detail="Status is invalid")
    if body.priority is not None and body.priority not in {"Low", "Normal", "High", "Urgent"}:
        raise HTTPException(status_code=400, detail="Priority is invalid")
    store = get_store()
    task = next((item for item in store["tasks"] if item["id"] == task_id), None)
    if not task:
        raise HTTPException(status_code=404, detail="Task was not found")
    actor = next(item for item in store["users"] if item["id"] == user["id"])
    can_manage = actor["roleKey"] in {"admin", "manager", "founder", "cofounder", "md"}
    if not can_manage and task.get(
        "assigneeId"
    ) != actor["id"]:
        raise HTTPException(status_code=403, detail="You can update only your tasks")
    if not can_manage and any(
        value is not None
        for value in (
            body.title,
            body.description,
            body.assigneeUsername,
            body.assigneeId,
            body.clientId,
            body.clientName,
            body.dueDate,
            body.priority,
        )
    ):
        raise HTTPException(status_code=403, detail="Only managers can edit task details")
    if body.assigneeUsername is not None or body.assigneeId is not None:
        assignee = next(
            (
                item
                for item in store["users"]
                if (
                    body.assigneeUsername
                    and item["username"].strip().lower() == body.assigneeUsername.strip().lower()
                )
                or (body.assigneeId and item["id"] == body.assigneeId)
            ),
            None,
        )
        if not assignee:
            raise HTTPException(status_code=404, detail="Employee username was not found")
        if not assignment_allowed(actor, assignee):
            raise HTTPException(status_code=403, detail="This assignment is not allowed by the hierarchy")
        task["assigneeId"] = assignee["id"]
        task["assigneeUsername"] = assignee["username"]
    if body.title is not None:
        task["title"] = body.title.strip()
    if body.description is not None:
        task["description"] = body.description.strip()
    if body.clientId is not None:
        task["clientId"] = body.clientId.strip()
    if body.clientName is not None:
        task["clientName"] = body.clientName.strip()
    if body.dueDate is not None:
        task["dueDate"] = body.dueDate
    if body.priority is not None:
        task["priority"] = body.priority
    if body.status is not None:
        task["status"] = body.status
    task["updatedAt"] = now_iso()
    target_id = (
        task["assignedById"] if actor["id"] == task["assigneeId"] else task["assigneeId"]
    )
    notification = create_notification(
        store,
        target_id,
        "Task updated",
        f"{task['title']} is now {task['status']}",
        task["id"],
    )
    add_audit(
        store,
        actor["id"],
        "TASK_UPDATED",
        f"{task['title']} updated",
    )
    save_store(store)
    background_tasks.add_task(deliver_push, target_id, notification)
    return response_for(store, actor["id"])


@app.post("/api/tasks/{task_id}/comments")
def add_task_comment(
    task_id: str,
    body: TaskCommentBody,
    background_tasks: BackgroundTasks,
    user: dict[str, Any] = Depends(current_user),
) -> dict[str, Any]:
    store = get_store()
    task = next((item for item in store["tasks"] if item["id"] == task_id), None)
    if not task:
        raise HTTPException(status_code=404, detail="Task was not found")
    actor = next(item for item in store["users"] if item["id"] == user["id"])
    if actor["roleKey"] not in {"admin", "manager", "founder", "cofounder", "md"} and task.get(
        "assigneeId"
    ) != actor["id"]:
        raise HTTPException(status_code=403, detail="This task is not available")
    comment = {
        "id": f"comment-{secrets.token_hex(8)}",
        "authorId": actor["id"],
        "message": body.message.strip(),
        "createdAt": now_iso(),
    }
    task.setdefault("comments", []).append(comment)
    task["updatedAt"] = now_iso()
    target_id = (
        task["assignedById"] if actor["id"] == task["assigneeId"] else task["assigneeId"]
    )
    notification = create_notification(
        store,
        target_id,
        "New task comment",
        f"{actor['name']} commented on {task['title']}",
        task["id"],
    )
    add_audit(store, actor["id"], "TASK_COMMENT", task["title"])
    save_store(store)
    background_tasks.add_task(deliver_push, target_id, notification)
    return response_for(store, actor["id"])


@app.post("/api/users")
def create_user(
    body: UserCreateBody, user: dict[str, Any] = Depends(current_user)
) -> dict[str, Any]:
    ensure_role(user, "admin", "md")
    if body.roleKey not in {"employee", "manager", "admin", "md", "founder", "cofounder"}:
        raise HTTPException(status_code=400, detail="Role is invalid")
    store = get_store()
    if any(
        member["username"].strip().lower() == body.username.strip().lower()
        for member in store["users"]
    ):
        raise HTTPException(status_code=409, detail="That username already exists")
    role_names = {
        "employee": "Employee",
        "manager": "Manager",
        "admin": "Administrator",
        "md": "Managing Director",
        "founder": "Founder",
        "cofounder": "Co-Founder",
    }
    created = now_iso()
    member = {
        "id": f"user-{secrets.token_hex(8)}",
        "username": body.username.strip(),
        "passwordHash": hash_password(body.password),
        "passwordChangedAt": created,
        "roleKey": body.roleKey,
        "role": role_names[body.roleKey],
        "name": body.name.strip(),
        "initials": slug_initials(body.name),
        "email": body.email.strip(),
        "phone": "",
        "dob": "",
        "photo": "",
        "attendance": [],
        "createdAt": created,
    }
    store["users"].append(member)
    add_audit(store, user["id"], "USER_CREATED", f"{member['name']} ({member['role']})")
    save_store(store)
    return response_for(store, user["id"])


@app.patch("/api/users/me")
def update_profile(
    body: ProfileBody, user: dict[str, Any] = Depends(current_user)
) -> dict[str, Any]:
    store = get_store()
    member = next(item for item in store["users"] if item["id"] == user["id"])
    if any(
        item["id"] != member["id"]
        and item["username"].strip().lower() == body.username.strip().lower()
        for item in store["users"]
    ):
        raise HTTPException(status_code=409, detail="That username is already in use")
    member["name"] = body.name.strip()
    member["username"] = body.username.strip()
    member["email"] = body.email.strip()
    member["phone"] = body.phone.strip()
    member["dob"] = body.dob.strip()
    member["initials"] = slug_initials(body.name)
    if body.photo:
        if not body.photo.startswith("data:image/"):
            raise HTTPException(status_code=400, detail="Profile photo format is invalid")
        member["photo"] = body.photo
    if body.password:
        member["passwordHash"] = hash_password(body.password)
        member["passwordChangedAt"] = now_iso()
    add_audit(store, member["id"], "PROFILE_UPDATED", "Profile information updated")
    save_store(store)
    return response_for(store, member["id"])


@app.post("/api/clients")
def create_client(
    body: ClientBody, user: dict[str, Any] = Depends(current_user)
) -> dict[str, Any]:
    ensure_role(user, "admin", "manager", "md")
    store = get_store()
    client = {
        "id": f"client-{secrets.token_hex(8)}",
        "name": body.name.strip(),
        "initials": slug_initials(body.name),
        "calendar": {},
    }
    store["clients"].append(client)
    add_audit(store, user["id"], "CLIENT_CREATED", client["name"])
    save_store(store)
    response = response_for(store, user["id"])
    response["clientId"] = client["id"]
    return response


@app.post("/api/planner")
def add_planner_item(
    body: PlannerBody, user: dict[str, Any] = Depends(current_user)
) -> dict[str, Any]:
    ensure_role(user, "admin", "manager", "md")
    store = get_store()
    client = next(
        (item for item in store["clients"] if item["id"] == body.clientId), None
    )
    if not client:
        raise HTTPException(status_code=404, detail="Client was not found")
    client.setdefault("calendar", {}).setdefault(body.date, []).append(body.work.strip())
    add_audit(
        store, user["id"], "PLANNER_ITEM", f"{client['name']}: {body.work.strip()}"
    )
    save_store(store)
    return response_for(store, user["id"])


@app.delete("/api/planner")
def delete_planner_item(
    body: PlannerDeleteBody, user: dict[str, Any] = Depends(current_user)
) -> dict[str, Any]:
    ensure_role(user, "admin", "manager", "md")
    store = get_store()
    client = next(
        (item for item in store["clients"] if item["id"] == body.clientId), None
    )
    if not client:
        raise HTTPException(status_code=404, detail="Client was not found")
    works = client.setdefault("calendar", {}).get(body.date, [])
    if body.index >= len(works):
        raise HTTPException(status_code=404, detail="Planner item was not found")
    removed = works.pop(body.index)
    if not works:
        client["calendar"].pop(body.date, None)
    add_audit(store, user["id"], "PLANNER_CLEARED", f"{client['name']}: {removed}")
    save_store(store)
    return response_for(store, user["id"])


HUB_COLLECTIONS = {
    "leaves",
    "selfTasks",
    "notes",
    "contentItems",
    "approvals",
    "ideas",
    "meetings",
    "announcements",
    "files",
    "sops",
    "credentials",
    "finance",
    "driveLinks",
}
PERSONAL_HUB_COLLECTIONS = {"selfTasks", "notes", "files"}
HUB_LEADERSHIP_ROLES = {"admin", "manager", "founder", "cofounder", "md"}


def validate_hub_collection(collection: str) -> None:
    if collection not in HUB_COLLECTIONS:
        raise HTTPException(status_code=404, detail="Workspace collection was not found")


def validate_hub_payload(payload: dict[str, Any]) -> None:
    if len(json.dumps(payload, ensure_ascii=True)) > 100_000:
        raise HTTPException(status_code=413, detail="Workspace record is too large")
    if len(payload) > 60:
        raise HTTPException(status_code=400, detail="Workspace record has too many fields")


def prepare_hub_payload(
    collection: str,
    payload: dict[str, Any],
    user: dict[str, Any],
    *,
    creating: bool,
) -> dict[str, Any]:
    clean = json.loads(json.dumps(payload))
    clean.pop("passwordHash", None)
    clean.pop("secretEncrypted", None)
    if collection in PERSONAL_HUB_COLLECTIONS or collection == "leaves":
        clean["ownerId"] = user["id"] if creating else clean.get("ownerId", user["id"])
    if collection == "credentials" and "secret" in clean:
        clean["secretEncrypted"] = encrypt_vault_secret(str(clean.pop("secret")))
        if user.get("roleKey") == "manager":
            clean["accessLevel"] = "Managers"
    return clean


@app.post("/api/hub/{collection}")
def create_hub_record(
    collection: str,
    body: HubRecordBody,
    user: dict[str, Any] = Depends(current_user),
) -> dict[str, Any]:
    validate_hub_collection(collection)
    validate_hub_payload(body.payload)
    if collection not in PERSONAL_HUB_COLLECTIONS | {"leaves"}:
        ensure_role(user, *HUB_LEADERSHIP_ROLES)
    store = get_store()
    record = prepare_hub_payload(collection, body.payload, user, creating=True)
    record["id"] = f"{collection.rstrip('s').lower()}-{secrets.token_hex(8)}"
    record["createdAt"] = now_iso()
    if collection == "leaves":
        record["employeeName"] = user["name"]
        record["status"] = "Pending"
    store.setdefault("hub", {}).setdefault(collection, []).insert(0, record)
    if collection == "leaves":
        for member in store["users"]:
            if member.get("roleKey") in {"admin", "manager", "md"}:
                create_notification(
                    store,
                    member["id"],
                    "Leave request submitted",
                    f"{user['name']} requested {record.get('type', 'leave')}",
                )
    elif collection == "announcements":
        for member in store["users"]:
            if member["id"] != user["id"]:
                create_notification(
                    store,
                    member["id"],
                    record.get("title", "Agency announcement"),
                    record.get("body", "A new agency announcement was posted."),
                )
    add_audit(store, user["id"], "HUB_RECORD_CREATED", f"{collection}: {record.get('title', record['id'])}")
    save_store(store)
    return response_for(store, user["id"])


@app.patch("/api/hub/{collection}/{record_id}")
def update_hub_record(
    collection: str,
    record_id: str,
    body: HubRecordBody,
    user: dict[str, Any] = Depends(current_user),
) -> dict[str, Any]:
    validate_hub_collection(collection)
    validate_hub_payload(body.payload)
    store = get_store()
    record = next(
        (item for item in store.setdefault("hub", {}).setdefault(collection, []) if item.get("id") == record_id),
        None,
    )
    if not record:
        raise HTTPException(status_code=404, detail="Workspace record was not found")
    leadership = user.get("roleKey") in HUB_LEADERSHIP_ROLES
    if collection in PERSONAL_HUB_COLLECTIONS:
        if record.get("ownerId") != user["id"]:
            raise HTTPException(status_code=403, detail="This private record is not available")
    elif collection == "leaves":
        if not leadership:
            raise HTTPException(status_code=403, detail="Only a manager can update a leave request")
    elif not leadership:
        raise HTTPException(status_code=403, detail="This action is not allowed")
    changes = prepare_hub_payload(collection, body.payload, user, creating=False)
    changes.pop("id", None)
    changes.pop("createdAt", None)
    changes.pop("ownerId", None)
    record.update(changes)
    record["updatedAt"] = now_iso()
    if collection == "leaves" and record.get("ownerId"):
        create_notification(
            store,
            record["ownerId"],
            f"Leave {record.get('status', 'updated').lower()}",
            f"Your {record.get('type', 'leave')} request is now {record.get('status', 'updated')}.",
        )
    add_audit(store, user["id"], "HUB_RECORD_UPDATED", f"{collection}: {record_id}")
    save_store(store)
    return response_for(store, user["id"])


@app.delete("/api/hub/{collection}/{record_id}")
def delete_hub_record(
    collection: str,
    record_id: str,
    user: dict[str, Any] = Depends(current_user),
) -> dict[str, Any]:
    validate_hub_collection(collection)
    store = get_store()
    records = store.setdefault("hub", {}).setdefault(collection, [])
    record = next((item for item in records if item.get("id") == record_id), None)
    if not record:
        raise HTTPException(status_code=404, detail="Workspace record was not found")
    leadership = user.get("roleKey") in HUB_LEADERSHIP_ROLES
    if collection in PERSONAL_HUB_COLLECTIONS:
        allowed = record.get("ownerId") == user["id"]
    else:
        allowed = leadership
    if not allowed:
        raise HTTPException(status_code=403, detail="This action is not allowed")
    records.remove(record)
    add_audit(store, user["id"], "HUB_RECORD_DELETED", f"{collection}: {record_id}")
    save_store(store)
    return response_for(store, user["id"])


@app.get("/api/notifications")
def notifications(user: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    store = get_store()
    items = [
        item
        for item in store.get("notifications", [])
        if item.get("userId") == user["id"] and not item.get("read")
    ]
    return {"ok": True, "notifications": items[-30:]}


@app.post("/api/notifications/read")
def read_notifications(
    body: NotificationReadBody, user: dict[str, Any] = Depends(current_user)
) -> dict[str, bool]:
    store = get_store()
    identifiers = set(body.ids)
    for item in store.get("notifications", []):
        if item.get("userId") == user["id"] and (
            not identifiers or item.get("id") in identifiers
        ):
            item["read"] = True
    save_store(store)
    return {"ok": True}


@app.get("/api/push/public-key")
def push_public_key() -> dict[str, str | bool]:
    public_key = get_vapid_keys().get("public", "")
    return {"ok": bool(public_key), "publicKey": public_key}


@app.post("/api/push/subscribe")
def subscribe_push(
    body: PushSubscriptionBody, user: dict[str, Any] = Depends(current_user)
) -> dict[str, bool]:
    subscription = body.subscription
    endpoint = subscription.get("endpoint", "")
    if not endpoint:
        raise HTTPException(status_code=400, detail="Push subscription is invalid")
    store = get_store()
    subscriptions = store.setdefault("pushSubscriptions", {}).setdefault(user["id"], [])
    subscriptions = [
        item for item in subscriptions if item.get("endpoint") != endpoint
    ]
    subscriptions.append(subscription)
    store["pushSubscriptions"][user["id"]] = subscriptions[-5:]
    save_store(store)
    return {"ok": True}


@app.get("/api/export")
def export_workbook(user: dict[str, Any] = Depends(current_user)) -> FileResponse:
    ensure_role(user, "admin", "manager", "founder", "cofounder", "md")
    store = get_store()
    sync_workbook(store)
    return FileResponse(
        WORKBOOK_FILE,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        filename=WORKBOOK_FILE.name,
    )


@app.post("/api/admin/reset")
def reset_company_data(
    user: dict[str, Any] = Depends(current_user),
) -> dict[str, Any]:
    ensure_role(user, "admin", "md")
    store = default_store()
    add_audit(store, user["id"], "DATA_RESET", "Company sample data reset")
    save_store(store)
    new_md = next(item for item in store["users"] if item["roleKey"] == "md")
    response = response_for(store, new_md["id"])
    response["token"] = encode_token(new_md["id"])
    return response


DATA_DIR.mkdir(parents=True, exist_ok=True)
RECORDS_DIR.mkdir(parents=True, exist_ok=True)
if not DATA_FILE.exists():
    initial_store = default_store()
    save_store(initial_store, "Initial company records created")

@app.get("/")
@app.get("/index.html")
def mobile_app() -> FileResponse:
    return FileResponse(ROOT / "index.html", media_type="text/html", headers={"Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"})


@app.get("/attendance-sheet.html")
def attendance_report() -> FileResponse:
    return FileResponse(ROOT / "attendance-sheet.html", media_type="text/html")


@app.get("/manifest.webmanifest")
def manifest() -> FileResponse:
    return FileResponse(
        ROOT / "manifest.webmanifest", media_type="application/manifest+json"
    )


@app.get("/service-worker.js")
def service_worker() -> FileResponse:
    return FileResponse(
        ROOT / "service-worker.js",
        media_type="application/javascript",
        headers={"Service-Worker-Allowed": "/"},
    )


@app.get("/styles-hub.css")
def hub_styles() -> FileResponse:
    return FileResponse(ROOT / "styles-hub.css", media_type="text/css", headers={"Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"})


@app.get("/styles-hub.latest.css")
def hub_styles_latest() -> FileResponse:
    return FileResponse(ROOT / "styles-hub.latest.css", media_type="text/css", headers={"Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"})


@app.get("/app-hub.js")
def hub_script() -> FileResponse:
    return FileResponse(ROOT / "app-hub.js", media_type="application/javascript", headers={"Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"})


@app.get("/app-hub.latest.js")
def hub_script_latest() -> FileResponse:
    return FileResponse(ROOT / "app-hub.latest.js", media_type="application/javascript", headers={"Cache-Control": "no-store, no-cache, must-revalidate, max-age=0"})


@app.get("/offline.html")
def offline_page() -> FileResponse:
    return FileResponse(ROOT / "offline.html", media_type="text/html")


app.mount("/assets", StaticFiles(directory=ROOT / "assets"), name="assets")
