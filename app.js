// ======================================
// 1. Firebase Imports
// ======================================

import { initializeApp } from
    "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from
    "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";

import {
    getFirestore,
    getDoc,
    collection,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    onSnapshot,
    serverTimestamp,
    setDoc,
    query,
    where,
    writeBatch,
    arrayUnion
} from
    "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";


// ======================================
// 2. Firebase Configuration
// ======================================

const firebaseConfig = {
    apiKey: "AIzaSyBte-Yxns1gWAHhJryEB5Pq4VMHO7UffUo",
    authDomain: "teamcloud-f3ae0.firebaseapp.com",
    projectId: "teamcloud-f3ae0",
    storageBucket: "teamcloud-f3ae0.firebasestorage.app",
    messagingSenderId: "563275968535",
    appId: "1:563275968535:web:1b4014ced3fa82351a6c52"
};


// ======================================
// 3. Initialize Firebase
// ======================================

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const db = getFirestore(app);


// ======================================
// 4. HTML Elements
// ======================================

// Authentication

const authSection = document.getElementById("auth-section");

const dashboardSection = document.getElementById("dashboard-section");

const authForm = document.getElementById("auth-form");

const authTitle = document.getElementById("auth-title");

const authButton = document.getElementById("auth-button");

const authMessage = document.getElementById("auth-message");

const toggleAuthButton = document.getElementById("toggle-auth");

const logoutButton = document.getElementById("logout-button");


// Tasks

const taskModal = document.getElementById("task-modal");

const taskForm = document.getElementById("task-form");

const addTaskButton = document.getElementById("add-task-button");

const cancelTaskButton = document.getElementById("cancel-task-button");

const tasksList = document.getElementById("tasks-list");

const searchInput = document.getElementById("search-input");

const filterStatus = document.getElementById("filter-status");


// Teams

const teamsSection = document.getElementById("teams-section");

const teamsList = document.getElementById("teams-list");

const createTeamButton = document.getElementById("create-team-button");

const teamModal = document.getElementById("team-modal");

const teamForm = document.getElementById("team-form");

const cancelTeamButton = document.getElementById("cancel-team-button");

const teamNameInput = document.getElementById("team-name");


// Team Workspace

const teamWorkspace = document.getElementById("team-workspace");

const backToTeamsButton = document.getElementById("back-to-teams-button");

const currentTeamName = document.getElementById("current-team-name");

const currentTeamRole = document.getElementById("current-team-role");


// Invitations

const invitationsPanel = document.getElementById("invitations-panel");

const invitationsList = document.getElementById("invitations-list");

const inviteMemberPanel = document.getElementById("invite-member-panel");

const inviteMemberForm = document.getElementById("invite-member-form");

const inviteEmailInput = document.getElementById("invite-email");

const invitationMessage = document.getElementById("invitation-message");

const sendInvitationButton = document.getElementById("send-invitation-button");


// ======================================
// 5. Application Variables
// ======================================

let isSignUp = false;

let currentUser = null;

let tasks = [];

let teams = [];

let invitations = [];

let teamRoles = {};

let currentTeamId = null;

let currentTeamRoleValue = null;

let editingTaskId = null;

let unsubscribeTasks = null;

let unsubscribeTeams = null;

let unsubscribeInvitations = null;


// ======================================
// 6. Authentication Mode
// ======================================

toggleAuthButton.addEventListener("click", () => {

    isSignUp = !isSignUp;

    authTitle.textContent = isSignUp
        ? "Create Account"
        : "Welcome Back";

    authButton.textContent = isSignUp
        ? "Sign Up"
        : "Login";

    toggleAuthButton.textContent = isSignUp
        ? "Login"
        : "Sign Up";

    document.querySelector(".switch-auth").childNodes[0].textContent =
        isSignUp
            ? "Already have an account? "
            : "Don't have an account? ";

    authMessage.textContent = "";

});


// ======================================
// 7. Login and Sign Up
// ======================================

authForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const email = document.getElementById("email").value.trim();

    const password = document.getElementById("password").value;

    authMessage.textContent = "Please wait...";

    try {

        let userCredential;

        if (isSignUp) {

            userCredential = await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

            await setDoc(
                doc(db, "users", userCredential.user.uid),
                {
                    uid: userCredential.user.uid,
                    email: userCredential.user.email,
                    createdAt: serverTimestamp()
                }
            );

            authMessage.textContent = "Account created successfully!";

        } else {

            userCredential = await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            await setDoc(
                doc(db, "users", userCredential.user.uid),
                {
                    uid: userCredential.user.uid,
                    email: userCredential.user.email,
                    lastLoginAt: serverTimestamp()
                },
                { merge: true }
            );

            authMessage.textContent = "Login successful!";

        }

    } catch (error) {

        console.error("Authentication error:", error);

        authMessage.textContent = error.message;

    }

});


// ======================================
// 8. Authentication State
// ======================================

onAuthStateChanged(auth, (user) => {

    currentUser = user;

    if (user) {

        authSection.classList.add("hidden");

        dashboardSection.classList.remove("hidden");

        teamsSection.classList.remove("hidden");

        teamWorkspace.classList.add("hidden");

        currentTeamId = null;

        currentTeamRoleValue = null;

        teamRoles = {};

        loadTeams();

        loadInvitations();

    } else {

        authSection.classList.remove("hidden");

        dashboardSection.classList.add("hidden");

        tasks = [];

        teams = [];

        invitations = [];

        teamRoles = {};

        currentTeamId = null;

        currentTeamRoleValue = null;

        if (unsubscribeTasks) {

            unsubscribeTasks();

            unsubscribeTasks = null;

        }

        if (unsubscribeTeams) {

            unsubscribeTeams();

            unsubscribeTeams = null;

        }

        if (unsubscribeInvitations) {

            unsubscribeInvitations();

            unsubscribeInvitations = null;

        }

        renderTasks();

        updateStatistics();

        renderInvitations();

    }

});


// ======================================
// 9. Logout
// ======================================

logoutButton.addEventListener("click", async () => {

    try {

        await signOut(auth);

    } catch (error) {

        alert(error.message);

    }

});


// ======================================
// 10. Load User Teams
// ======================================

function loadTeams() {

    if (!currentUser) return;

    if (unsubscribeTeams) {

        unsubscribeTeams();

    }

    const teamsQuery = query(
        collection(db, "teams"),
        where("memberUids", "array-contains", currentUser.uid)
    );

    unsubscribeTeams = onSnapshot(

        teamsQuery,

        async (snapshot) => {

            teams = snapshot.docs.map((document) => ({

                id: document.id,

                ...document.data()

            }));

            teamRoles = {};

            await Promise.all(

                teams.map(async (team) => {

                    try {

                        const memberReference = doc(
                            db,
                            "teams",
                            team.id,
                            "members",
                            currentUser.uid
                        );

                        const memberSnapshot = await getDoc(
                            memberReference
                        );

                        if (memberSnapshot.exists()) {

                            const role = memberSnapshot.data().role;

                            if (
                                role === "manager" ||
                                role === "member"
                            ) {

                                teamRoles[team.id] = role;

                            }

                        }

                    } catch (error) {

                        console.error(
                            "Error loading team role:",
                            error
                        );

                    }

                })

            );

            renderTeams();

        },

        (error) => {

            console.error("Error loading teams:", error);

            alert("Could not load teams: " + error.message);

        }

    );

}


// ======================================
// 11. Render Teams
// ======================================

function renderTeams() {

    if (teams.length === 0) {

        teamsList.innerHTML = `
            <p class="empty-message">
                You haven't joined any teams yet.
            </p>
        `;

        return;

    }

    teamsList.innerHTML = teams.map((team) => {

        const role = teamRoles[team.id];

        const roleText = role === "manager"
            ? "Manager"
            : role === "member"
                ? "Member"
                : "Loading...";

        return `

            <div class="team-card">

                <h3>${escapeHTML(team.name)}</h3>

                <p>Role: ${roleText}</p>

                <p>
                    Members: ${(team.memberUids || []).length}
                </p>

                <button
                    class="open-team-button"
                    data-id="${escapeHTML(team.id)}"
                >
                    Open Team
                </button>

            </div>

        `;

    }).join("");

}


// ======================================
// 12. Open Team Workspace
// ======================================

teamsList.addEventListener("click", async (event) => {

    const openButton = event.target.closest(".open-team-button");

    if (!openButton) return;

    if (!currentUser) return;

    const teamId = openButton.dataset.id;

    const selectedTeam = teams.find(
        (team) => team.id === teamId
    );

    if (!selectedTeam) return;

    try {

        openButton.disabled = true;

        openButton.textContent = "Loading...";

        // Read the actual membership document.

        const memberReference = doc(
            db,
            "teams",
            teamId,
            "members",
            currentUser.uid
        );

        const memberSnapshot = await getDoc(memberReference);

        if (!memberSnapshot.exists()) {

            alert("You are not a member of this team.");

            return;

        }

        const memberData = memberSnapshot.data();

        const role = memberData.role;

        if (
            role !== "manager" &&
            role !== "member"
        ) {

            alert("Invalid team role. Please contact the manager.");

            return;

        }

        // Store the actual role from Firestore.

        currentTeamId = teamId;

        currentTeamRoleValue = role;

        teamRoles[teamId] = role;

        currentTeamName.textContent = selectedTeam.name;

        currentTeamRole.textContent =
            "Role: " +
            (role === "manager" ? "Manager" : "Member");

        // Only managers can invite members.

        inviteMemberPanel.classList.toggle(
            "hidden",
            role !== "manager"
        );

        invitationMessage.textContent = "";

        inviteMemberForm.reset();

        teamsSection.classList.add("hidden");

        teamWorkspace.classList.remove("hidden");

        searchInput.value = "";

        filterStatus.value = "all";

        loadTeamTasks();

    } catch (error) {

        console.error("Error opening team:", error);

        alert("Could not open team: " + error.message);

    } finally {

        openButton.disabled = false;

        openButton.textContent = "Open Team";

    }

});


// ======================================
// 13. Back to Teams
// ======================================

backToTeamsButton.addEventListener("click", () => {

    if (unsubscribeTasks) {

        unsubscribeTasks();

        unsubscribeTasks = null;

    }

    currentTeamId = null;

    currentTeamRoleValue = null;

    tasks = [];

    renderTasks();

    updateStatistics();

    teamWorkspace.classList.add("hidden");

    teamsSection.classList.remove("hidden");

});


// ======================================
// 14. Load Selected Team Tasks
// ======================================

function loadTeamTasks() {

    if (!currentTeamId) return;

    if (unsubscribeTasks) {

        unsubscribeTasks();

        unsubscribeTasks = null;

    }

    tasks = [];

    renderTasks();

    updateStatistics();

    const tasksCollection = collection(
        db,
        "teams",
        currentTeamId,
        "tasks"
    );

    unsubscribeTasks = onSnapshot(

        tasksCollection,

        (snapshot) => {

            tasks = snapshot.docs.map((document) => ({

                id: document.id,

                ...document.data()

            }));

            renderTasks();

            updateStatistics();

        },

        (error) => {

            console.error("Error loading team tasks:", error);

            alert("Could not load team tasks: " + error.message);

        }

    );

}


// ======================================
// 15. Create Team Modal Controls
// ======================================

createTeamButton.addEventListener("click", () => {

    teamModal.classList.remove("hidden");

});


cancelTeamButton.addEventListener("click", () => {

    teamModal.classList.add("hidden");

    teamForm.reset();

});


// ======================================
// 16. Create New Team
// ======================================

teamForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!currentUser) return;

    const teamName = teamNameInput.value.trim();

    if (!teamName) {

        alert("Please enter a team name.");

        return;

    }

    try {

        const batch = writeBatch(db);

        const teamReference = doc(collection(db, "teams"));

        const memberReference = doc(
            db,
            "teams",
            teamReference.id,
            "members",
            currentUser.uid
        );

        batch.set(teamReference, {

            name: teamName,

            createdBy: currentUser.uid,

            memberUids: [currentUser.uid],

            createdAt: serverTimestamp()

        });

        batch.set(memberReference, {

            uid: currentUser.uid,

            email: currentUser.email,

            role: "manager",

            joinedAt: serverTimestamp()

        });

        await batch.commit();

        alert("Team created successfully!");

        teamModal.classList.add("hidden");

        teamForm.reset();

    } catch (error) {

        console.error("Error creating team:", error);

        alert("Could not create team: " + error.message);

    }

});


// ======================================
// 17. Send Team Invitation
// ======================================

inviteMemberForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!currentUser || !currentTeamId) return;

    if (currentTeamRoleValue !== "manager") {

        alert("Only the team manager can invite members.");

        return;

    }

    const invitedEmail = inviteEmailInput.value
        .trim()
        .toLowerCase();

    const currentEmail = currentUser.email
        .trim()
        .toLowerCase();

    if (!invitedEmail) {

        invitationMessage.textContent = "Please enter an email address.";

        return;

    }

    if (invitedEmail === currentEmail) {

        invitationMessage.textContent =
            "You cannot invite yourself.";

        return;

    }

    const selectedTeam = teams.find(
        (team) => team.id === currentTeamId
    );

    if (!selectedTeam) {

        invitationMessage.textContent =
            "Team information could not be found.";

        return;

    }

    try {

        sendInvitationButton.disabled = true;

        sendInvitationButton.textContent = "Sending...";

        invitationMessage.textContent = "";

        await addDoc(

            collection(db, "invitations"),

            {

                teamId: currentTeamId,

                teamName: selectedTeam.name,

                invitedEmail: invitedEmail,

                invitedBy: currentUser.uid,

                invitedByEmail: currentUser.email,

                status: "pending",

                createdAt: serverTimestamp()

            }

        );

        invitationMessage.textContent =
            "Invitation created successfully! The user can see it inside TeamCloud.";

        invitationMessage.style.color = "green";

        inviteMemberForm.reset();

    } catch (error) {

        console.error("Error sending invitation:", error);

        invitationMessage.textContent =
            "Could not create invitation: " + error.message;

        invitationMessage.style.color = "red";

    } finally {

        sendInvitationButton.disabled = false;

        sendInvitationButton.textContent = "Send Invitation";

    }

});


// ======================================
// 18. Load Invitations for Current User
// ======================================

function loadInvitations() {

    if (!currentUser || !currentUser.email) return;

    if (unsubscribeInvitations) {

        unsubscribeInvitations();

        unsubscribeInvitations = null;

    }

    const normalizedEmail = currentUser.email
        .trim()
        .toLowerCase();

    const invitationsQuery = query(

        collection(db, "invitations"),

        where("invitedEmail", "==", normalizedEmail)

    );

    unsubscribeInvitations = onSnapshot(

        invitationsQuery,

        (snapshot) => {

            invitations = snapshot.docs.map((document) => ({

                id: document.id,

                ...document.data()

            })).filter((invitation) => {

                return invitation.status === "pending";

            });

            renderInvitations();

        },

        (error) => {

            console.error("Error loading invitations:", error);

            invitationsList.innerHTML = `
                <p class="empty-message">
                    Could not load invitations.
                </p>
            `;

        }

    );

}


// ======================================
// 19. Render Invitations
// ======================================

function renderInvitations() {

    if (!invitationsPanel || !invitationsList) return;

    if (!currentUser || invitations.length === 0) {

        invitationsPanel.classList.add("hidden");

        invitationsList.innerHTML = `
            <p class="empty-message">
                No pending invitations.
            </p>
        `;

        return;

    }

    invitationsPanel.classList.remove("hidden");

    invitationsList.innerHTML = invitations.map((invitation) => `

        <div class="invitation-card">

            <h3>${escapeHTML(invitation.teamName)}</h3>

            <p>
                Invited by:
                ${escapeHTML(invitation.invitedByEmail)}
            </p>

            <p>
                Status: Pending
            </p>

            <div class="invitation-actions">

                <button
                    class="accept-invitation-button"
                    data-id="${escapeHTML(invitation.id)}"
                >
                    Accept
                </button>

                <button
                    class="reject-invitation-button"
                    data-id="${escapeHTML(invitation.id)}"
                >
                    Reject
                </button>

            </div>

        </div>

    `).join("");

}


// ======================================
// 20. Accept or Reject Invitations
// ======================================

invitationsList.addEventListener("click", async (event) => {

    const acceptButton = event.target.closest(
        ".accept-invitation-button"
    );

    const rejectButton = event.target.closest(
        ".reject-invitation-button"
    );

    if (!acceptButton && !rejectButton) return;

    if (!currentUser) return;

    const button = acceptButton || rejectButton;

    const invitationId = button.dataset.id;

    const invitation = invitations.find(
        (item) => item.id === invitationId
    );

    if (!invitation) return;

    const normalizedEmail = currentUser.email
        .trim()
        .toLowerCase();

    if (invitation.invitedEmail !== normalizedEmail) {

        alert("This invitation does not belong to your account.");

        return;

    }

    try {

        button.disabled = true;

        if (acceptButton) {

            // Accept invitation.

            const batch = writeBatch(db);

            const invitationReference = doc(
                db,
                "invitations",
                invitationId
            );

            const teamReference = doc(
                db,
                "teams",
                invitation.teamId
            );

            const memberReference = doc(
                db,
                "teams",
                invitation.teamId,
                "members",
                currentUser.uid
            );

            // Update invitation status.

            batch.update(invitationReference, {

                status: "accepted",

                respondedAt: serverTimestamp()

            });

            // Add user to the team.

            batch.update(teamReference, {

                memberUids: arrayUnion(currentUser.uid)

            });

            // Create member record.

            batch.set(memberReference, {

                uid: currentUser.uid,

                email: currentUser.email,

                role: "member",

                invitationId: invitationId,

                joinedAt: serverTimestamp()

            });

            await batch.commit();

            alert(
                "Invitation accepted! You have joined the team."
            );

        } else {

            // Reject invitation.

            const invitationReference = doc(
                db,
                "invitations",
                invitationId
            );

            await updateDoc(invitationReference, {

                status: "rejected",

                respondedAt: serverTimestamp()

            });

            alert("Invitation rejected.");

        }

    } catch (error) {

        console.error("Invitation action error:", error);

        alert(
            "Could not process invitation: " + error.message
        );

        button.disabled = false;

    }

});


// ======================================
// 21. Open Add Task Modal
// ======================================

addTaskButton.addEventListener("click", () => {

    if (!currentTeamId) {

        alert("Please open a team first.");

        return;

    }

    editingTaskId = null;

    taskForm.reset();

    document.getElementById("modal-title").textContent =
        "Add New Task";

    document.getElementById("save-task-button").textContent =
        "Save Task";

    taskModal.classList.remove("hidden");

});


// ======================================
// 22. Close Task Modal
// ======================================

cancelTaskButton.addEventListener("click", () => {

    taskModal.classList.add("hidden");

    taskForm.reset();

    editingTaskId = null;

});


// ======================================
// 23. Add or Update Task
// ======================================

taskForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!currentUser || !currentTeamId) {

        alert("Please open a team first.");

        return;

    }

    if (editingTaskId && currentTeamRoleValue !== "manager") {

        alert("Only the team manager can edit tasks.");

        return;

    }

    const taskData = {

        title: document.getElementById("task-title").value.trim(),

        description: document.getElementById("task-description").value.trim(),

        assignedTo: document.getElementById("task-assignee").value.trim(),

        deadline: document.getElementById("task-deadline").value,

        status: document.getElementById("task-status").value,

        updatedAt: serverTimestamp()

    };

    try {

        if (editingTaskId) {

            const taskReference = doc(
                db,
                "teams",
                currentTeamId,
                "tasks",
                editingTaskId
            );

            await updateDoc(taskReference, taskData);

        } else {

            await addDoc(

                collection(
                    db,
                    "teams",
                    currentTeamId,
                    "tasks"
                ),

                {

                    ...taskData,

                    createdBy: currentUser.uid,

                    createdAt: serverTimestamp()

                }

            );

        }

        taskModal.classList.add("hidden");

        taskForm.reset();

        editingTaskId = null;

    } catch (error) {

        console.error("Error saving task:", error);

        alert("Error saving task: " + error.message);

    }

});


// ======================================
// 24. Escape HTML
// ======================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, (character) => {

        const entities = {

            "&": "&amp;",

            "<": "&lt;",

            ">": "&gt;",

            '"': "&quot;",

            "'": "&#39;"

        };

        return entities[character];

    });

}


// ======================================
// 25. Render Tasks
// ======================================

function renderTasks() {

    const searchText = searchInput.value.toLowerCase();

    const selectedStatus = filterStatus.value;

    const filteredTasks = tasks.filter((task) => {

        const matchesSearch =

            (task.title || "").toLowerCase().includes(searchText) ||

            (task.assignedTo || "").toLowerCase().includes(searchText);

        const matchesStatus =

            selectedStatus === "all" ||

            task.status === selectedStatus;

        return matchesSearch && matchesStatus;

    });


    if (filteredTasks.length === 0) {

        tasksList.innerHTML =
            '<p class="empty-message">No tasks found.</p>';

        return;

    }


    tasksList.innerHTML = filteredTasks.map((task) => `

        <div class="task-card">

            <div>

                <h3>${escapeHTML(task.title)}</h3>

                <p>${escapeHTML(task.description)}</p>

                <p>
                    Assigned To:
                    ${escapeHTML(task.assignedTo)}
                </p>

                <p>
                    Deadline:
                    ${escapeHTML(task.deadline)}
                </p>

            </div>

            <div class="task-actions">

                <select
                    class="status-select"
                    data-id="${escapeHTML(task.id)}"
                    aria-label="Change task status"
                >

                    <option value="To Do"
                        ${task.status === "To Do" ? "selected" : ""}>
                        To Do
                    </option>

                    <option value="In Progress"
                        ${task.status === "In Progress" ? "selected" : ""}>
                        In Progress
                    </option>

                    <option value="Completed"
                        ${task.status === "Completed" ? "selected" : ""}>
                        Completed
                    </option>

                </select>

                ${
                    currentTeamRoleValue === "manager"
                        ? `
                            <button
                                class="edit-button"
                                data-id="${escapeHTML(task.id)}"
                            >
                                Edit
                            </button>

                            <button
                                class="delete-button"
                                data-id="${escapeHTML(task.id)}"
                            >
                                Delete
                            </button>
                        `
                        : ""
                }

            </div>

        </div>

    `).join("");

}


// ======================================
// 26. Edit and Delete Tasks
// ======================================

tasksList.addEventListener("click", async (event) => {

    const editButton = event.target.closest(".edit-button");

    const deleteButton = event.target.closest(".delete-button");


    // Edit Task

    if (editButton) {

        if (currentTeamRoleValue !== "manager") {

            alert("Only the team manager can edit tasks.");

            return;

        }

        const taskId = editButton.dataset.id;

        const task = tasks.find(
            (item) => item.id === taskId
        );

        if (!task) return;

        editingTaskId = taskId;

        document.getElementById("modal-title").textContent =
            "Edit Task";

        document.getElementById("save-task-button").textContent =
            "Update Task";

        document.getElementById("task-title").value =
            task.title || "";

        document.getElementById("task-description").value =
            task.description || "";

        document.getElementById("task-assignee").value =
            task.assignedTo || "";

        document.getElementById("task-deadline").value =
            task.deadline || "";

        document.getElementById("task-status").value =
            task.status || "To Do";

        taskModal.classList.remove("hidden");

    }


    // Delete Task

    if (deleteButton) {

        if (currentTeamRoleValue !== "manager") {

            alert("Only the team manager can delete tasks.");

            return;

        }

        const taskId = deleteButton.dataset.id;

        const confirmed = confirm(
            "Are you sure you want to delete this task?"
        );

        if (!confirmed) return;

        try {

            await deleteDoc(

                doc(
                    db,
                    "teams",
                    currentTeamId,
                    "tasks",
                    taskId
                )

            );

        } catch (error) {

            console.error("Error deleting task:", error);

            alert("Error deleting task: " + error.message);

        }

    }

});


// ======================================
// 27. Change Task Status
// ======================================

tasksList.addEventListener("change", async (event) => {

    if (!event.target.classList.contains("status-select")) return;

    if (!currentTeamId) return;

    const taskId = event.target.dataset.id;

    const newStatus = event.target.value;

    try {

        await updateDoc(

            doc(
                db,
                "teams",
                currentTeamId,
                "tasks",
                taskId
            ),

            {

                status: newStatus,

                updatedAt: serverTimestamp()

            }

        );

    } catch (error) {

        console.error("Error updating status:", error);

        alert("Error updating status: " + error.message);

    }

});


// ======================================
// 28. Update Dashboard Statistics
// ======================================

function updateStatistics() {

    const total = tasks.length;

    const todo = tasks.filter(
        (task) => task.status === "To Do"
    ).length;

    const inProgress = tasks.filter(
        (task) => task.status === "In Progress"
    ).length;

    const completed = tasks.filter(
        (task) => task.status === "Completed"
    ).length;


    document.getElementById("total-tasks").textContent = total;

    document.getElementById("todo-tasks").textContent = todo;

    document.getElementById("progress-tasks").textContent =
        inProgress;

    document.getElementById("completed-tasks").textContent =
        completed;


    const percentage = total === 0
        ? 0
        : Math.round((completed / total) * 100);


    document.getElementById("progress-fill").style.width =
        percentage + "%";

    document.getElementById("progress-text").textContent =
        percentage + "% Completed";

}


// ======================================
// 29. Search and Filter
// ======================================

searchInput.addEventListener("input", renderTasks);

filterStatus.addEventListener("change", renderTasks);