<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Akun Admin Default untuk Testing & Penilaian
        User::firstOrCreate(
            ['email' => 'admin@demo.com'],
            [
                'name' => 'Administrator Portofolio',
                'password' => Hash::make('password123'),
            ]
        );

        // 2. Data portofolio dari latihan sebelumnya
        $this->call([
            PortfolioSeeder::class,
        ]);
    }
}