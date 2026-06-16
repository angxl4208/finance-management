import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://xcluoqhyzehenalsxoru.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjbHVvcWh5emVoZW5hbHN4b3J1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEyNzU4OTYsImV4cCI6MjA5Njg1MTg5Nn0.Nu2yaxAvweHnQ_l4WyF-Gic3vcVUtHy7QDnTbl3M36A';

const supabase = createClient(supabaseUrl, supabaseKey);

const fixedExpenses = [
  {
    category: 'Security & Cleaning Salary',
    amount: 30000,
    type: 'Fixed',
    description: 'Salary for security guards and sweepers'
  },
  {
    category: 'Generator Diesel',
    amount: 2000,
    type: 'Fixed',
    description: 'Diesel fuel replenishment for generator'
  },
  {
    category: 'Phenyl & Floor Cleaners',
    amount: 1500,
    type: 'Fixed',
    description: 'Cleaning materials and detergents'
  },
  {
    category: 'Water & Garbage Collection',
    amount: 1100,
    type: 'Fixed',
    description: 'Municipal disposal & plumbing checks'
  }
];

async function seed() {
  console.log('Seeding fixed expenses...');
  const { error } = await supabase.from('expenses').insert(fixedExpenses);
  if (error) console.error('Error:', error);
  else console.log('Fixed expenses seeded successfully!');
}

seed();
