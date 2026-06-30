const XLSX = require('xlsx');

// 1. Hostel Data
const hostels = [
  { Name: 'Boys Hostel 1', 'Room Number': '101', Capacity: 2, Type: 'Male' },
  { Name: 'Boys Hostel 1', 'Room Number': '102', Capacity: 2, Type: 'Male' },
  { Name: 'Girls Hostel 1', 'Room Number': '201', Capacity: 3, Type: 'Female' },
  { Name: 'Girls Hostel 1', 'Room Number': '202', Capacity: 1, Type: 'Female' }
];

const hostelSheet = XLSX.utils.json_to_sheet(hostels);
const hostelWorkbook = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(hostelWorkbook, hostelSheet, 'Hostels');
XLSX.writeFile(hostelWorkbook, 'Hostels.xlsx');

// 2. Participant Data
const participants = [
  { Name: 'Rahul', Gender: 'Male' },
  { Name: 'Amit', Gender: 'Male' },
  { Name: 'Rohan', Gender: 'Male' },
  { Name: 'Karan', Gender: 'Male' },
  { Name: 'Vikram', Gender: 'Male' }, 
  { Name: 'Priya', Gender: 'Female' },
  { Name: 'Neha', Gender: 'Female' },
  { Name: 'Sneha', Gender: 'Female' },
  { Name: 'Anjali', Gender: 'Female' }
];

const participantSheet = XLSX.utils.json_to_sheet(participants);
const participantWorkbook = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(participantWorkbook, participantSheet, 'Participants');
XLSX.writeFile(participantWorkbook, 'Participants.xlsx');

console.log("Success! Hostels.xlsx and Participants.xlsx generated.");