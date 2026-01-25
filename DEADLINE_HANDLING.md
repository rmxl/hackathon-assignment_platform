# Deadline Handling Documentation

## Overview
This document explains how assignment deadlines are handled throughout the system, including validation, defaults, categorization, and editing capabilities.

---

## 1. Default Deadline Behavior

### Automatic Defaults
When an assignment is created or updated **without a deadline**, the system automatically applies a **7-day default** from the creation date.

**Implementation Locations:**

- **Backend (database.js)**: Lines 58-79
  - For new assignments: Sets deadline to `created_at + 7 days`
  - For updated assignments: Preserves existing deadline or sets default
  - Logs warnings when defaults are applied

- **Frontend Student Portal (app.js)**: Lines 84-89
  - Fallback logic for missing deadlines in UI display
  - Ensures assignments always show a valid deadline

---

## 2. Database Validation

### Save Assignment Logic (`src/backend/database.js`)

```javascript
// For NEW assignments:
if (!deadline || deadline.trim() === '') {
    const defaultDeadline = new Date(createdAt.getTime() + 7 * 24 * 60 * 60 * 1000);
    deadline = defaultDeadline.toISOString();
    console.log(`⚠️  No deadline provided, setting default: ${deadline}`);
}

// For UPDATED assignments:
if (!deadline || deadline.trim() === '') {
    deadline = assignments[index].deadline; // Keep existing
    if (!deadline || deadline.trim() === '') {
        const defaultDeadline = new Date();
        defaultDeadline.setDate(defaultDeadline.getDate() + 7);
        deadline = defaultDeadline.toISOString();
    }
}
```

### Deadline Validation Features:
✅ **Empty strings** are caught and replaced with defaults  
✅ **Missing fields** trigger automatic deadline generation  
✅ **Updates** preserve existing deadlines if new one not provided  
✅ **Logging** alerts when defaults are applied  

---

## 3. Student Portal Categorization

### Assignment Tabs (`src/renderer/student/app.js`)

Assignments are categorized based on **deadline status**, not completion status:

#### **Current Tab**
- Assignments where `deadline > now`
- Shows all active assignments regardless of completion
- Sorted by deadline (earliest first)

#### **Upcoming Tab**
- Assignments with `postingDate` in the future
- Sorted by posting date

#### **Past Tab**
- Assignments where `deadline < now`
- Shows expired assignments
- Sorted by deadline (most recent first)

**Key Logic:**
```javascript
const deadlineDate = new Date(deadline);
deadlineDate.setHours(23, 59, 59, 999); // End of day

if (deadlineDate < now) {
    assignmentsData.past.push(transformedAssignment);
} else if (isPosted) {
    assignmentsData.current.push(transformedAssignment);
}
```

---

## 4. Professor Deadline Editing

### Edit Capability
Professors can **edit assignment deadlines** at any time through the professor portal.

**Edit Flow:**
1. Click "Edit" button on any assignment
2. Assignment data loads into form, including current deadline
3. Deadline field shows in `datetime-local` format
4. Professor can modify the deadline
5. Click "Publish Assignment" to save changes

**Implementation Details:**

- **Form Field**: `<input type="datetime-local" id="assign-deadline">` (professor/index.html line 129)
- **Load Logic**: `editAssignment()` function (professor/app.js line 1282-1309)
- **Save Logic**: Publish button handler (professor/app.js line 1399)

**Features:**
✅ Deadlines are **always editable** after creation  
✅ Empty deadlines get **7-day default** when editing  
✅ Timezone conversion handled automatically  
✅ Updates preserve assignment ID and add `updated_at` timestamp  

---

## 5. Fixed Deadline Issues

### Historical Fix
A one-time script (`fix_deadlines.js`) was run to fix 4 existing assignments that had empty deadline fields:

```
⚠️  Assignment 1: "Parsed Assignment" → Fixed: 2026-01-31T13:37:41.157Z
⚠️  Assignment 2: "Untitled" → Fixed: 2026-01-31T17:51:49.348Z
⚠️  Assignment 3: "INLP ASSIGN 1" → Fixed: 2026-02-01T05:36:15.127Z
⚠️  Assignment 4: "Parsed Assignment" → Fixed: 2026-02-01T05:49:15.029Z
```

All assignments now have valid deadlines in `assignments_db.json`.

---

## 6. Deadline Display Formats

### Student View
- **Card Display**: `formatDate(deadline)` shows as "MMM DD, YYYY"
- **Status Badges**: Show days remaining or "Overdue"
- **TBA Fallback**: Shows "TBA" if deadline somehow missing (rare)

### Professor View
- **DateTime Picker**: Shows deadline in browser's local timezone
- **ISO Format**: Stored as UTC in database
- **Automatic Conversion**: Handles timezone offset when loading/saving

---

## 7. Testing Recommendations

To verify deadline handling works correctly:

1. **Create assignment without deadline** → Should get 7-day default
2. **Edit existing assignment** → Deadline field should be populated
3. **Update deadline** → Changes should save and reflect in student portal
4. **Check categorization** → Assignments should move to Past tab after deadline
5. **Empty deadline edge case** → Should never appear (validation catches)

---

## 8. Future Enhancements

Potential improvements to deadline handling:

- [ ] Bulk deadline editor for multiple assignments
- [ ] Deadline extension requests from students
- [ ] Email/notification reminders before deadline
- [ ] Grace period configuration (e.g., accept submissions 1 hour after)
- [ ] Deadline templates (e.g., "2 weeks", "end of month")
- [ ] Calendar view of all assignment deadlines

---

## Summary

✅ **All deadlines have defaults** (7 days from creation)  
✅ **Empty deadlines are caught and fixed** in database layer  
✅ **Professors can edit deadlines** any time through the portal  
✅ **Categorization uses deadline**, not completion status  
✅ **Existing empty deadlines have been fixed** in the database  
✅ **Timezone handling** is automatic and correct  

The system is **robust** and **flexible** regarding deadline management.
