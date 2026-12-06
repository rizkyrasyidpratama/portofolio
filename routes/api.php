<?php

use App\Http\Controllers\Api\PortfolioController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes — Portofolio Publik
|--------------------------------------------------------------------------
*/

Route::prefix('portfolio')->group(function () {
    // --- 1. Endpoint Publik (READ-ONLY / GET) ---
    Route::get('/profile',         [PortfolioController::class, 'profile']);
    Route::get('/skills',          [PortfolioController::class, 'skills']);
    Route::get('/projects',        [PortfolioController::class, 'projects']);
    Route::get('/projects/{slug}', [PortfolioController::class, 'projectDetail']);
    Route::get('/experiences',     [PortfolioController::class, 'experiences']);
    Route::get('/certificates',    [PortfolioController::class, 'certificates']);

    // --- 2. Endpoint Publik (MUTATION / POST) ---
    // Rate limiting: maksimal 5 request per 1 menit per IP untuk mencegah spam.
    Route::post('/messages', [PortfolioController::class, 'storeMessage'])
        ->middleware('throttle:5,1');
});