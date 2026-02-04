# 🩸 Blood Request API - Testing Guide

## ✅ Feature Complete!

You now have a fully functional Blood Request Management system with:
- ✅ Create blood requests
- ✅ View all requests (with filters & pagination)
- ✅ View single request
- ✅ View your own requests
- ✅ Update requests
- ✅ Delete requests
- ✅ Zod validation
- ✅ Redis caching
- ✅ Smart filtering & sorting

---

## 🚀 API Endpoints

### 1. Create Blood Request
**POST** `http://localhost:5001/api/requests`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json
```

**Body:**
```json
{
  "blood_group": "O+",
  "units_needed": 2,
  "hospital_name": "Apollo Hospital",
  "hospital_address": "123 Main Street, Medical District",
  "city": "Chennai",
  "state": "Tamil Nadu",
  "urgency": "urgent",
  "contact_number": "9876543210",
  "additional_info": "Patient needs blood for surgery tomorrow morning"
}
```

**Valid Values:**
- `blood_group`: A+, A-, B+, B-, AB+, AB-, O+, O-
- `units_needed`: 1-10
- `urgency`: normal, urgent, critical
- `contact_number`: 10 digits starting with 6-9

---

### 2. Get All Blood Requests (with Filters)
**GET** `http://localhost:5001/api/requests`

**Query Parameters (all optional):**
```
?blood_group=O+
&city=Chennai
&state=Tamil Nadu
&urgency=urgent
&status=active
&page=1
&limit=10
```

**Examples:**

**Get all O+ requests:**
```
GET http://localhost:5001/api/requests?blood_group=O+
```

**Get urgent requests in Chennai:**
```
GET http://localhost:5001/api/requests?city=Chennai&urgency=urgent
```

**Get page 2 with 20 items:**
```
GET http://localhost:5001/api/requests?page=2&limit=20
```

**Response:**
```json
{
  "success": true,
  "cached": false,
  "data": {
    "requests": [
      {
        "id": 1,
        "user_id": 1,
        "blood_group": "O+",
        "units_needed": 2,
        "hospital_name": "Apollo Hospital",
        "hospital_address": "123 Main Street",
        "city": "Chennai",
        "state": "Tamil Nadu",
        "urgency": "urgent",
        "contact_number": "9876543210",
        "additional_info": "Patient needs blood for surgery",
        "status": "active",
        "created_at": "2024-02-04T10:30:00.000Z",
        "updated_at": "2024-02-04T10:30:00.000Z"
      }
    ],
    "pagination": {
      "currentPage": 1,
      "totalPages": 1,
      "totalRequests": 1,
      "requestsPerPage": 10,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
}
```

---

### 3. Get Single Blood Request
**GET** `http://localhost:5001/api/requests/:id`

**Example:**
```
GET http://localhost:5001/api/requests/1
```

**Response:**
```json
{
  "success": true,
  "cached": false,
  "data": {
    "request": {
      "id": 1,
      "user_id": 1,
      "blood_group": "O+",
      "units_needed": 2,
      "hospital_name": "Apollo Hospital",
      ...
    }
  }
}
```

---

### 4. Get My Requests
**GET** `http://localhost:5001/api/requests/user/my`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Response:**
```json
{
  "success": true,
  "data": {
    "requests": [...],
    "total": 3
  }
}
```

---

### 5. Update Blood Request
**PUT** `http://localhost:5001/api/requests/:id`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
Content-Type: application/json
```

**Body (all fields optional):**
```json
{
  "urgency": "critical",
  "units_needed": 3,
  "status": "fulfilled"
}
```

**Valid Status Values:**
- `active` - Request is still open
- `fulfilled` - Blood received
- `cancelled` - Request cancelled

---

### 6. Delete Blood Request
**DELETE** `http://localhost:5001/api/requests/:id`

**Headers:**
```
Authorization: Bearer YOUR_TOKEN
```

**Response:**
```json
{
  "success": true,
  "message": "Blood request deleted successfully"
}
```

---

## 🧪 Complete Testing Flow

### Step 1: Register & Login
```bash
# Register
POST http://localhost:5001/api/auth/register
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "test123",
  "phone": "9876543210",
  "blood_group": "O+",
  "date_of_birth": "1990-01-01",
  "gender": "male",
  "address": "123 Street",
  "city": "Chennai",
  "state": "Tamil Nadu",
  "pincode": "600001",
  "is_donor": true
}

# Login
POST http://localhost:5001/api/auth/login
{
  "email": "john@example.com",
  "password": "test123"
}

# Copy the token from response
```

---

### Step 2: Create Blood Requests

**Request 1 - Urgent O+ in Chennai:**
```json
POST http://localhost:5001/api/requests
Authorization: Bearer YOUR_TOKEN

{
  "blood_group": "O+",
  "units_needed": 2,
  "hospital_name": "Apollo Hospital",
  "hospital_address": "123 Main Street, Medical District",
  "city": "Chennai",
  "state": "Tamil Nadu",
  "urgency": "urgent",
  "contact_number": "9876543210",
  "additional_info": "Surgery scheduled for tomorrow"
}
```

**Request 2 - Critical AB+ in Mumbai:**
```json
POST http://localhost:5001/api/requests
Authorization: Bearer YOUR_TOKEN

{
  "blood_group": "AB+",
  "units_needed": 4,
  "hospital_name": "Fortis Hospital",
  "hospital_address": "456 Park Avenue",
  "city": "Mumbai",
  "state": "Maharashtra",
  "urgency": "critical",
  "contact_number": "9123456789",
  "additional_info": "Emergency case - accident victim"
}
```

**Request 3 - Normal A+ in Delhi:**
```json
POST http://localhost:5001/api/requests
Authorization: Bearer YOUR_TOKEN

{
  "blood_group": "A+",
  "units_needed": 1,
  "hospital_name": "AIIMS",
  "hospital_address": "Ansari Nagar",
  "city": "Delhi",
  "state": "Delhi",
  "urgency": "normal",
  "contact_number": "9988776655"
}
```

---

### Step 3: Test Filtering

**Get all O+ requests:**
```
GET http://localhost:5001/api/requests?blood_group=O+
```

**Get urgent requests:**
```
GET http://localhost:5001/api/requests?urgency=urgent
```

**Get requests in Chennai:**
```
GET http://localhost:5001/api/requests?city=Chennai
```

**Get critical O+ requests in Mumbai:**
```
GET http://localhost:5001/api/requests?blood_group=O+&city=Mumbai&urgency=critical
```

---

### Step 4: Test Caching

**First request (from database):**
```
GET http://localhost:5001/api/requests?blood_group=O+
```
Response: `"cached": false`

**Second request (from cache):**
```
GET http://localhost:5001/api/requests?blood_group=O+
```
Response: `"cached": true` ⚡ (Much faster!)

---

### Step 5: Test Updates

**Update urgency to critical:**
```json
PUT http://localhost:5001/api/requests/1
Authorization: Bearer YOUR_TOKEN

{
  "urgency": "critical"
}
```

**Mark as fulfilled:**
```json
PUT http://localhost:5001/api/requests/1
Authorization: Bearer YOUR_TOKEN

{
  "status": "fulfilled"
}
```

---

### Step 6: Test Validation

**Invalid blood group:**
```json
POST http://localhost:5001/api/requests
Authorization: Bearer YOUR_TOKEN

{
  "blood_group": "Z+",  // ❌ Invalid
  "units_needed": 2,
  ...
}
```

**Response:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "blood_group",
      "message": "Invalid blood group. Must be one of: A+, A-, B+, B-, AB+, AB-, O+, O-"
    }
  ]
}
```

**Too many units:**
```json
{
  "units_needed": 15  // ❌ Max is 10
}
```

**Invalid phone:**
```json
{
  "contact_number": "1234567890"  // ❌ Must start with 6-9
}
```

---

## 🎯 Smart Features

### 1. **Automatic Sorting**
Requests are sorted by:
1. **Urgency** (Critical → Urgent → Normal)
2. **Newest first**

So critical requests always appear first!

### 2. **Redis Caching**
- All requests cached for 5 minutes
- Single request cached for 10 minutes
- Cache cleared on create/update/delete

### 3. **Pagination**
```json
"pagination": {
  "currentPage": 1,
  "totalPages": 3,
  "totalRequests": 25,
  "requestsPerPage": 10,
  "hasNextPage": true,
  "hasPrevPage": false
}
```

### 4. **Security**
- ✅ Only authenticated users can create
- ✅ Only request creator can update/delete
- ✅ All inputs validated with Zod

---

## 📊 Redis Cache Keys

| Key Pattern | Purpose | TTL |
|-------------|---------|-----|
| `request:{id}` | Single request | 10 min |
| `requests:O+:all:...` | Filtered requests | 5 min |
| `requests:all:Chennai:...` | City filtered | 5 min |

---

## ✅ Testing Checklist

- [ ] Create blood request
- [ ] Get all requests
- [ ] Filter by blood group
- [ ] Filter by city
- [ ] Filter by urgency
- [ ] Test pagination
- [ ] Get single request
- [ ] Get my requests
- [ ] Update request
- [ ] Mark as fulfilled
- [ ] Delete request
- [ ] Test validation errors
- [ ] Verify caching (check "cached" field)
- [ ] Test unauthorized access

---

## 🔍 Donor Search API (NEW)

### 1. Search Donors
**GET** `http://localhost:5001/api/donors`

**Query Parameters (all optional):**
```
?blood_group=O+
&city=Chennai
&state=Tamil Nadu
&page=1
&limit=10
```

**Example:**
```
GET http://localhost:5001/api/donors?blood_group=O+&city=Chennai
```

**Response:**
```json
{
  "success": true,
  "cached": false,
  "data": {
    "donors": [
      {
        "id": 1,
        "name": "John Doe",
        "email": "john@example.com",
        "phone": "9876543210",
        "blood_group": "O+",
        "city": "Chennai",
        "state": "Tamil Nadu",
        "is_donor": true,
        "created_at": "2024-02-04T10:30:00.000Z"
      }
    ],
    "pagination": {
      "totalDonors": 1,
      "totalPages": 1,
      "currentPage": 1,
      "limit": 10
    }
  }
}
```

---

## 🤝 Volunteering API (NEW)

This allows donors to say "I want to help" for a specific blood request.

### 1. Express Interest
**POST** `http://localhost:5001/api/volunteers/express-interest`

**Headers:**
```
Authorization: Bearer DONOR_TOKEN
Content-Type: application/json
```

**Body:**
```json
{
  "request_id": 2,
  "message": "I can reach the hospital by 6 PM today."
}
```

---

### 2. View Volunteers (For Request Owner)
If you posted a request, use this to see who wants to help you.

**GET** `http://localhost:5001/api/volunteers/request/:requestId`

**Headers:**
```
Authorization: Bearer REQUESTER_TOKEN
```

---

## �️ Donation Management API (NEW)

Track and confirm successful blood donations.

### 1. Confirm Donation (Requester Action)
When the donor actually finishes donating, the requester uses this to record the success.

**POST** `http://localhost:5001/api/donations/confirm`

**Headers:**
```
Authorization: Bearer REQUESTER_TOKEN
```

**Body:**
```json
{
  "request_id": 2,
  "donor_id": 5,
  "units_donated": 1,
  "hospital_name": "City Care Hospital"
}
```

---

### 2. View My Donation History (Donor Action)
See all the times you have helped others.

**GET** `http://localhost:5001/api/donations/my-history`

**Headers:**
```
Authorization: Bearer DONOR_TOKEN
```

---

## 🎉 Final Backend Ecosystem
✅ **Authentication** - Secure access
✅ **Blood Requests** - Post & Manage needs
✅ **Donor Discovery** - Filter & Find help
✅ **Volunteering** - Express interest & messages
✅ **Donation Tracking** - Confirm success & history!

Your backend is now 100% feature-complete for a production-ready logic flow. 🚀
