import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://xcluoqhyzehenalsxoru.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhjbHVvcWh5emVoZW5hbHN4b3J1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEyNzU4OTYsImV4cCI6MjA5Njg1MTg5Nn0.Nu2yaxAvweHnQ_l4WyF-Gic3vcVUtHy7QDnTbl3M36A';

const supabase = createClient(supabaseUrl, supabaseKey);

async function test() {
  const { data, error } = await supabase.from('residents').select('*');
  if (error) {
    console.error('Error fetching:', error);
  } else {
    console.log('Fetched data:', data);
  }
}

test();
