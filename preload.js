const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getExpenses: () => ipcRenderer.invoke('get-expenses'),
  saveExpense: (expense) => ipcRenderer.invoke('save-expense', expense),
  deleteExpense: (id) => ipcRenderer.invoke('delete-expense', id),
  selectImage: () => ipcRenderer.invoke('select-image')
});
