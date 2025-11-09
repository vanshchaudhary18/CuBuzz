// In-memory user model for demo and tests
let users = [];
let idCounter = 1;

function reset() {
  users = [];
  idCounter = 1;
}

async function createUser({ username, name, email, password, role = 'user' }) {
  const user = { id: idCounter++, username, name, email, password, role };
  users.push(user);
  // Return a shallow copy
  return { ...user };
}

function findByEmail(email) {
  return users.find((u) => u.email === email);
}

function findById(id) {
  return users.find((u) => u.id === id);
}

module.exports = { createUser, findByEmail, findById, reset };
