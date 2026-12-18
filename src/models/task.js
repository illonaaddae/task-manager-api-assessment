// In-memory task storage
let tasks = [];
let nextId = 1;

const VALID_PRIORITIES = ['low', 'medium', 'high'];
// Per owner, so one user filling their store cannot block everyone else
const MAX_TASKS = 1000;
const MAX_TITLE_LENGTH = 200;
const MAX_DESCRIPTION_LENGTH = 2000;

const Task = {
  // Get all tasks owned by a user
  findAll: (ownerId) => {
    return tasks.filter(task => task.ownerId === ownerId);
  },

  // Get task by ID, scoped to its owner
  findById: (id, ownerId) => {
    return tasks.find(task => task.id === id && task.ownerId === ownerId) || null;
  },

  // Create a new task (returns null once this owner holds MAX_TASKS tasks)
  create: (data, ownerId) => {
    if (tasks.filter(task => task.ownerId === ownerId).length >= MAX_TASKS) return null;

    const task = {
      id: nextId++,
      ownerId,
      title: data.title,
      description: data.description || '',
      completed: false,
      priority: VALID_PRIORITIES.includes(data.priority) ? data.priority : 'medium',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    tasks.push(task);
    return task;
  },

  // Update a task
  update: (id, ownerId, data) => {
    const index = tasks.findIndex(task => task.id === id && task.ownerId === ownerId);
    if (index === -1) return null;

    const task = tasks[index];
    const updated = {
      ...task,
      title: data.title !== undefined ? data.title : task.title,
      description: data.description !== undefined ? data.description : task.description,
      completed: data.completed !== undefined ? data.completed : task.completed,
      priority: data.priority !== undefined && VALID_PRIORITIES.includes(data.priority) 
        ? data.priority 
        : task.priority,
      updatedAt: new Date().toISOString()
    };
    tasks[index] = updated;
    return updated;
  },

  // Delete a task
  delete: (id, ownerId) => {
    const index = tasks.findIndex(task => task.id === id && task.ownerId === ownerId);
    if (index === -1) return false;
    tasks.splice(index, 1);
    return true;
  },

  // Reset tasks (for testing)
  reset: () => {
    tasks = [];
    nextId = 1;
  },

  // Get valid priorities
  getValidPriorities: () => VALID_PRIORITIES,

  MAX_TASKS,
  MAX_TITLE_LENGTH,
  MAX_DESCRIPTION_LENGTH
};

module.exports = Task;
