<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Message extends Model
{
    use HasFactory;

    // Tabel yang menerima input publik: pakai whitelist ($fillable).
    // 'is_read' SENGAJA tidak dimasukkan agar pengunjung tidak bisa memanipulasi status baca.
    protected $fillable = ['sender_name', 'sender_email', 'subject', 'body'];

    protected $casts = [
        'is_read' => 'boolean',
    ];
}