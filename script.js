
console.log("HISAAB application started!");

// ==========================================
// 1. INITIAL DATA AND VARIABLES
// ==========================================

let groups = [];

try {
    groups = JSON.parse(localStorage.getItem("groups")) || [];
} catch (error) {
    console.error("Could not load saved groups:", error);
    groups = [];
}

// Support previously created groups
groups.forEach(function(group) {

    if (!Array.isArray(group.members)) {
        group.members = [];
    }

    if (!Array.isArray(group.expenses)) {
        group.expenses = [];
    }

    group.expenses.forEach(function(expense) {
        if (!Array.isArray(expense.participantIds)) {
            expense.participantIds = [];
        }
    });

});

let selectedGroupId = null;
let editingExpenseId = null;


// ==========================================
// 2. HTML ELEMENTS
// ==========================================

const addGroupBtn = document.getElementById("addGroupBtn");
const groupNameInput = document.getElementById("groupName");
const groupList = document.getElementById("groupList");

const totalGroups = document.getElementById("totalGroups");
const totalExpenses = document.getElementById("totalExpenses");

const groupDetails = document.getElementById("groupDetails");
const selectedGroupName = document.getElementById("selectedGroupName");

const memberNameInput = document.getElementById("memberName");
const addMemberBtn = document.getElementById("addMemberBtn");
const memberList = document.getElementById("memberList");

const backBtn = document.getElementById("backBtn");

const expenseDescription = document.getElementById("expenseDescription");
const expenseAmount = document.getElementById("expenseAmount");
const paidBy = document.getElementById("paidBy");
const participantOptions = document.getElementById("participantOptions");

const addExpenseBtn = document.getElementById("addExpenseBtn");
const expenseList = document.getElementById("expenseList");

const balanceList = document.getElementById("balanceList");
const settlementList = document.getElementById("settlementList");


// ==========================================
// 3. HELPER FUNCTIONS
// ==========================================

// Save all groups
function saveGroups() {

    localStorage.setItem("groups", JSON.stringify(groups));

}


// Get selected group
function getSelectedGroup() {

    return groups.find(function(group) {
        return group.id === selectedGroupId;
    });

}


// Format paise into Indian currency
function formatMoney(amountInPaise) {

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(amountInPaise / 100);

}


// ==========================================
// 4. GROUP MANAGEMENT
// ==========================================

// Create group
addGroupBtn.addEventListener("click", function() {

    const name = groupNameInput.value.trim();

    if (name === "") {
        alert("Please enter a group name!");
        return;
    }

    const newGroup = {
        id: Date.now(),
        name: name,
        members: [],
        expenses: []
    };

    groups.push(newGroup);

    saveGroups();
    displayGroups();

    groupNameInput.value = "";

});


// Display groups
function displayGroups() {

    groupList.innerHTML = "";

    totalGroups.textContent = groups.length;

    // Calculate total expenses across all groups
    const total = groups.reduce(function(sum, group) {

        return sum + group.expenses.reduce(function(groupSum, expense) {

            return groupSum + expense.amountPaise;

        }, 0);

    }, 0);

    totalExpenses.textContent = formatMoney(total);

    if (groups.length === 0) {

        groupList.textContent = "No groups created yet.";
        return;

    }

    groups.forEach(function(group) {

        const card = document.createElement("div");
        card.className = "group-card";

        const heading = document.createElement("h3");
        heading.textContent = group.name;

        const count = document.createElement("p");
        count.textContent = group.members.length + " Members";

        const button = document.createElement("button");
        button.textContent = "Manage Members";

        button.addEventListener("click", function() {
            openGroup(group.id);
        });

        card.append(heading, count, button);

        groupList.appendChild(card);

    });

}


// Open selected group
function openGroup(id) {

    selectedGroupId = id;

    const group = getSelectedGroup();

    if (!group) return;

    document.querySelector(".groups").style.display = "none";

    groupDetails.style.display = "block";

    selectedGroupName.textContent = group.name;

    displayMembers();
    renderExpenseOptions();
    displayExpenses();
    renderSettlement();

}


// ==========================================
// 5. MEMBER MANAGEMENT
// ==========================================

// Add member
addMemberBtn.addEventListener("click", function() {

    const name = memberNameInput.value.trim();

    const group = getSelectedGroup();

    if (!name) {
        alert("Please enter member name!");
        return;
    }

    if (!group) return;

    // Prevent duplicate members
    const duplicate = group.members.some(function(member) {

        return member.name.toLowerCase() === name.toLowerCase();

    });

    if (duplicate) {
        alert("Member already exists!");
        return;
    }

    const newMember = {
        id: Date.now(),
        name: name
    };

    group.members.push(newMember);

    saveGroups();

    displayMembers();
    displayGroups();
    renderExpenseOptions();
    renderSettlement();

    memberNameInput.value = "";

});


// Display members
function displayMembers() {

    memberList.innerHTML = "";

    const group = getSelectedGroup();

    if (!group) return;

    if (group.members.length === 0) {

        memberList.textContent = "No members added yet.";
        return;

    }

    group.members.forEach(function(member) {

        const card = document.createElement("div");

        card.className = "member-card";

        const name = document.createElement("span");
        name.textContent = member.name;

        const deleteBtn = document.createElement("button");

        deleteBtn.textContent = "Delete";
        deleteBtn.className = "delete-btn";

        deleteBtn.addEventListener("click", function() {
            deleteMember(member.id);
        });

        card.append(name, deleteBtn);

        memberList.appendChild(card);

    });

}


// Delete member
function deleteMember(id) {

    const group = getSelectedGroup();

    if (!group) return;

    // Prevent deleting members linked to expenses
    const hasExpense = group.expenses.some(function(expense) {

        return expense.paidBy === id ||
               expense.participantIds.includes(id);

    });

    if (hasExpense) {

        alert("This member is linked to an expense. Delete those expenses first.");
        return;

    }

    group.members = group.members.filter(function(member) {

        return member.id !== id;

    });

    saveGroups();

    displayMembers();
    displayGroups();
    renderExpenseOptions();
    renderSettlement();

}


// ==========================================
// 6. EXPENSE FORM OPTIONS
// ==========================================

function renderExpenseOptions() {

    const group = getSelectedGroup();

    if (!group) return;

    paidBy.innerHTML = '<option value="">Select member</option>';

    participantOptions.innerHTML = "";

    group.members.forEach(function(member) {

        // Payer dropdown
        const option = document.createElement("option");

        option.value = member.id;
        option.textContent = member.name;

        paidBy.appendChild(option);

        // Participant checkbox
        const label = document.createElement("label");

        label.className = "participant-option";

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.value = member.id;
        checkbox.className = "participant-checkbox";

        const name = document.createElement("span");

        name.textContent = member.name;

        label.append(checkbox, name);

        participantOptions.appendChild(label);

    });

}


// ==========================================
// 7. ADD AND UPDATE EXPENSE
// ==========================================

addExpenseBtn.addEventListener("click", function() {

    const group = getSelectedGroup();

    if (!group) return;

    const description = expenseDescription.value.trim();

    const amountInput = expenseAmount.value.trim();

    const amount = Number(amountInput);

    const amountPaise = Math.round(amount * 100);

    const payerId = Number(paidBy.value);

    // Get selected participants
    const selectedMembers = Array.from(
        document.querySelectorAll(".participant-checkbox:checked")
    ).map(function(checkbox) {

        return Number(checkbox.value);

    });


    // Validate expense name
    if (!description) {

        alert("Please enter expense name!");
        return;

    }


    // Validate amount
    if (
        !Number.isFinite(amount) ||
        !/^\d+(\.\d{1,2})?$/.test(amountInput) ||
        !Number.isSafeInteger(amountPaise) ||
        amountPaise <= 0
    ) {

        alert("Enter a valid amount with maximum 2 decimal places!");
        return;

    }


    // Validate payer
    if (!group.members.some(function(member) {

        return member.id === payerId;

    })) {

        alert("Please select who paid!");
        return;

    }


    // Validate participants
    if (selectedMembers.length === 0) {

        alert("Select at least one participant!");
        return;

    }


    const expenseData = {

        description: description,
        amountPaise: amountPaise,
        paidBy: payerId,
        participantIds: selectedMembers

    };


    // UPDATE EXISTING EXPENSE
    if (editingExpenseId !== null) {

        const expense = group.expenses.find(function(item) {

            return item.id === editingExpenseId;

        });

        if (!expense) {

            alert("Expense not found!");
            resetExpenseForm();
            return;

        }

        expense.description = expenseData.description;

        expense.amountPaise = expenseData.amountPaise;

        expense.paidBy = expenseData.paidBy;

        expense.participantIds = expenseData.participantIds;

        alert("Expense updated successfully!");

    }


    // CREATE NEW EXPENSE
    else {

        const newExpense = {

            id: Date.now(),
            ...expenseData

        };

        group.expenses.push(newExpense);

        alert("Expense added successfully!");

    }


    saveGroups();

    displayExpenses();
    displayGroups();

    resetExpenseForm();

});


// Reset expense form
function resetExpenseForm() {

    editingExpenseId = null;

    expenseDescription.value = "";

    expenseAmount.value = "";

    paidBy.value = "";

    document.querySelectorAll(".participant-checkbox").forEach(function(box) {

        box.checked = false;

    });

    addExpenseBtn.textContent = "+ Add Expense";

}


// ==========================================
// 8. CALCULATE EQUAL SHARES
// ==========================================

function calculateShares(expense) {

    const count = expense.participantIds.length;

    if (count === 0) return [];

    // Calculate base share in paise
    const baseShare = Math.floor(expense.amountPaise / count);

    // Calculate remaining paise
    const remainder = expense.amountPaise % count;

    return expense.participantIds.map(function(id, index) {

        return {

            memberId: id,

            share: baseShare + (index < remainder ? 1 : 0)

        };

    });

}


// ==========================================
// 9. DISPLAY EXPENSES
// ==========================================

function displayExpenses() {

    expenseList.innerHTML = "";

    const group = getSelectedGroup();

    if (!group) return;

    if (group.expenses.length === 0) {

        expenseList.textContent = "No expenses added yet.";

        renderSettlement();

        return;

    }

    group.expenses.forEach(function(expense) {

        const card = document.createElement("div");

        card.className = "expense-card";


        // Expense name
        const heading = document.createElement("h4");

        heading.textContent = expense.description;


        // Expense amount
        const amount = document.createElement("p");

        amount.textContent =
            "Amount: " + formatMoney(expense.amountPaise);


        // Payer
        const payer = group.members.find(function(member) {

            return member.id === expense.paidBy;

        });

        const paid = document.createElement("p");

        paid.textContent =
            "Paid by: " + (payer ? payer.name : "Unknown");


        const participantsHeading = document.createElement("p");

        participantsHeading.textContent = "Equal split:";

        card.append(heading, amount, paid, participantsHeading);


        // Display individual shares
        const shares = calculateShares(expense);

        shares.forEach(function(item) {

            const member = group.members.find(function(m) {

                return m.id === item.memberId;

            });

            const shareText = document.createElement("p");

            shareText.textContent =
                (member ? member.name : "Unknown") +
                " - " + formatMoney(item.share);

            card.appendChild(shareText);

        });


        // Edit button
        const editButton = document.createElement("button");

        editButton.textContent = "Edit Expense";

        editButton.className = "edit-btn";

        editButton.addEventListener("click", function() {

            editExpense(expense.id);

        });


        // Delete button
        const deleteButton = document.createElement("button");

        deleteButton.textContent = "Delete Expense";

        deleteButton.className = "delete-btn";

        deleteButton.addEventListener("click", function() {

            deleteExpense(expense.id);

        });

        card.append(editButton, deleteButton);

        expenseList.appendChild(card);

    });

    // Automatically refresh settlement
    renderSettlement();

}


// ==========================================
// 10. EDIT EXPENSE
// ==========================================

function editExpense(id) {

    const group = getSelectedGroup();

    if (!group) return;

    const expense = group.expenses.find(function(item) {

        return item.id === id;

    });

    if (!expense) return;

    editingExpenseId = id;

    // Fill existing data
    expenseDescription.value = expense.description;

    expenseAmount.value =
        (expense.amountPaise / 100).toFixed(2);

    paidBy.value = expense.paidBy;


    // Select previous participants
    document.querySelectorAll(".participant-checkbox").forEach(function(box) {

        box.checked = expense.participantIds.includes(
            Number(box.value)
        );

    });


    // Change button text
    addExpenseBtn.textContent = "Save Changes";


    // Scroll to expense form
    document.querySelector(".expense-form").scrollIntoView({

        behavior: "smooth",
        block: "center"

    });

}


// ==========================================
// 11. DELETE EXPENSE
// ==========================================

function deleteExpense(id) {

    const group = getSelectedGroup();

    if (!group) return;

    // Reset form if currently editing this expense
    if (editingExpenseId === id) {

        resetExpenseForm();

    }

    group.expenses = group.expenses.filter(function(expense) {

        return expense.id !== id;

    });

    saveGroups();

    displayExpenses();

    displayGroups();

}


// ==========================================
// 12. CALCULATE NET BALANCES
// ==========================================

function calculateBalances() {

    const group = getSelectedGroup();

    if (!group) return [];

    // Initially everyone's balance is zero
    const balances = group.members.map(function(member) {

        return {

            memberId: member.id,
            name: member.name,
            balance: 0

        };

    });


    // Process each expense
    group.expenses.forEach(function(expense) {

        // Add full payment to payer
        const payer = balances.find(function(member) {

            return member.memberId === expense.paidBy;

        });

        if (payer) {

            payer.balance += expense.amountPaise;

        }


        // Deduct each participant's share
        const shares = calculateShares(expense);

        shares.forEach(function(item) {

            const participant = balances.find(function(member) {

                return member.memberId === item.memberId;

            });

            if (participant) {

                participant.balance -= item.share;

            }

        });

    });

    return balances;

}


// ==========================================
// 13. MINIMUM TRANSACTION ALGORITHM
// ==========================================

function findMinimumSettlements(members) {

    // Work with integer paise balances
    const initialBalances = members.map(function(member) {

        return member.balance;

    });

    const memo = new Map();


    function solve(current) {

        // Find first unsettled member
        const i = current.findIndex(function(value) {

            return value !== 0;

        });


        // Everyone is settled
        if (i === -1) {

            return [];

        }


        // Memoization
        const key = current.join(",");

        if (memo.has(key)) {

            return memo.get(key);

        }


        let best = null;

        const triedBalances = new Set();


        // Try pairing first unsettled member
        // with every opposite balance
        for (let j = i + 1; j < current.length; j++) {

            // Skip same-sign balances
            if (current[i] * current[j] >= 0) {

                continue;

            }


            // Avoid duplicate balance combinations
            if (triedBalances.has(current[j])) {

                continue;

            }

            triedBalances.add(current[j]);


            // Calculate amount to transfer
            const amount = Math.min(
                Math.abs(current[i]),
                Math.abs(current[j])
            );


            // Determine payer and receiver
            let fromIndex;
            let toIndex;

            if (current[i] < 0) {

                fromIndex = i;
                toIndex = j;

            } else {

                fromIndex = j;
                toIndex = i;

            }


            // Create temporary balance array
            const next = [...current];


            // Update balances
            if (current[i] < 0) {

                next[i] += amount;
                next[j] -= amount;

            } else {

                next[i] -= amount;
                next[j] += amount;

            }


            // Solve remaining balances
            const remaining = solve(next);


            // Current transaction
            const transaction = {

                fromId: members[fromIndex].memberId,

                toId: members[toIndex].memberId,

                amountPaise: amount

            };


            const candidate = [
                transaction,
                ...remaining
            ];


            // Keep minimum transaction solution
            if (
                best === null ||
                candidate.length < best.length
            ) {

                best = candidate;

            }

        }


        const result = best || [];

        memo.set(key, result);

        return result;

    }


    return solve(initialBalances);

}


// ==========================================
// 14. DISPLAY SETTLEMENT SUMMARY
// ==========================================

function renderSettlement() {

    if (!balanceList || !settlementList) return;

    const balances = calculateBalances();

    balanceList.innerHTML = "";

    settlementList.innerHTML = "";


    if (balances.length === 0) {

        balanceList.textContent = "Add members to view balances.";

        settlementList.textContent = "No settlements available.";

        return;

    }


    // Check that all balances add up to zero
    const totalBalance = balances.reduce(function(sum, member) {

        return sum + member.balance;

    }, 0);


    if (totalBalance !== 0) {

        balanceList.textContent =
            "Balance calculation error. Please check expense data.";

        settlementList.textContent =
            "Settlement cannot be calculated.";

        console.error("Unbalanced group:", balances);

        return;

    }


    // Display individual balances
    balances.forEach(function(member) {

        const card = document.createElement("div");

        card.className = "balance-card";


        const name = document.createElement("span");

        name.textContent = member.name;


        const amount = document.createElement("span");

        if (member.balance > 0) {

            amount.textContent =
                formatMoney(member.balance) + " (Gets back)";

            amount.className = "positive-balance";

        } else if (member.balance < 0) {

            amount.textContent =
                formatMoney(Math.abs(member.balance)) + " (Owes)";

            amount.className = "negative-balance";

        } else {

            amount.textContent = "Settled";

            amount.className = "positive-balance";

        }


        card.append(name, amount);

        balanceList.appendChild(card);

    });


    // Calculate minimum transactions
    const transactions = findMinimumSettlements(balances);


    // Everyone settled
    if (transactions.length === 0) {

        settlementList.textContent = "Everyone is settled!";

        settlementList.className = "settlement-empty";

        return;

    }


    // Display transactions
    transactions.forEach(function(transaction) {

        const from = balances.find(function(member) {

            return member.memberId === transaction.fromId;

        });

        const to = balances.find(function(member) {

            return member.memberId === transaction.toId;

        });


        if (!from || !to) return;


        const card = document.createElement("div");

        card.className = "settlement-card";


        const message = document.createElement("p");

        message.textContent =
            from.name +
            " pays " +
            to.name +
            " " +
            formatMoney(transaction.amountPaise);


        card.appendChild(message);

        settlementList.appendChild(card);

    });

}


// ==========================================
// 15. BACK TO GROUPS
// ==========================================

backBtn.addEventListener("click", function() {

    resetExpenseForm();

    groupDetails.style.display = "none";

    document.querySelector(".groups").style.display = "block";

    selectedGroupId = null;

    displayGroups();

});


// ==========================================
// 16. INITIAL APPLICATION DISPLAY
// ==========================================

displayGroups();

console.log("HISAAB successfully loaded!");
