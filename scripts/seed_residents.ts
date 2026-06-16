import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://xcluoqhyzehenalsxoru.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjbHVvcWh5emVoZW5hbHN4b3J1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEyNzU4OTYsImV4cCI6MjA5Njg1MTg5Nn0.Nu2yaxAvweHnQ_l4WyF-Gic3vcVUtHy7QDnTbl3M36A';

const supabase = createClient(supabaseUrl, supabaseKey);

const firstNames = [
  'Arjun', 'Aavani', 'Aditya', 'Ishaan', 'Vihaan', 'Ananya', 'Diya', 'Saanvi',
  'Rohan', 'Aarav', 'Krish', 'Zara', 'Myra', 'Kabir', 'Aryan', 'Kiara',
  'Ishani', 'Advait', 'Dev', 'Anika', 'Ira', 'Riya', 'Kavya', 'Reyansh',
  'Vivaan', 'Atharv', 'Shaurya', 'Aanya'
];

const lastNames = [
  'Sharma', 'Verma', 'Gupta', 'Patel', 'Mehta', 'Singh', 'Reddy', 'Nair',
  'Iyer', 'Menon', 'Rao', 'Desai', 'Kulkarni', 'Joshi', 'Malhotra', 'Kapoor',
  'Bhandari', 'Chopra', 'Trivedi', 'Bose', 'Chatterjee', 'Das', 'Roy', 'Sen',
  'Aggarwal', 'Mishra', 'Pandey', 'Yadav'
];

async function seed() {
  console.log('Cleaning existing residents...');
  const { error: deleteError } = await supabase.from('residents').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  if (deleteError) {
    console.error('Error cleaning table:', deleteError);
    return;
  }

  const residents = [];
  const blocks = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  let count = 0;

  for (const block of blocks) {
    for (let i = 1; i <= 4; i++) {
       const flatNumber = `${block}${i}`;
       const ownerName = `${firstNames[count]} ${lastNames[count]}`;
       const mobileNumber = `9${Math.floor(100000000 + Math.random() * 900000000)}`;
       
       // 26 Bank Transfer, 2 Cash (G3 and G4 will be Cash)
       const paymentMethod = (block === 'G' && (i === 3 || i === 4)) ? 'Cash' : 'Bank Transfer';
       
       // Random Statuses for realism
       const statuses = ['Paid', 'Pending', 'Overdue'];
       const paymentStatus = statuses[Math.floor(Math.random() * 3)];
       const dueAmount = paymentStatus === 'Paid' ? 0 : 3000;

       residents.push({
         flat_number: flatNumber,
         owner_name: ownerName,
         mobile_number: mobileNumber,
         payment_method: paymentMethod,
         payment_status: paymentStatus,
         due_amount: dueAmount
       });
       count++;
    }
  }

  console.log(`Inserting ${residents.length} residents...`);
  const { error: insertError } = await supabase.from('residents').insert(residents);

  if (insertError) {
    console.error('Error inserting residents:', insertError);
  } else {
    console.log('Successfully seeded 28 residents!');
  }
}

seed();
