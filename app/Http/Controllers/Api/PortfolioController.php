<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMessageRequest;
use App\Models\Certificate;
use App\Models\Experience;
use App\Models\Message;
use App\Models\Profile;
use App\Models\Project;
use App\Models\Skill;
use Illuminate\Http\JsonResponse;

/**
 * PortfolioController
 *
 * Menyajikan data portofolio publik lewat endpoint RESTful GET (read-only)
 * dan menerima pesan kontak lewat endpoint POST (Latihan 5b).
 * Nama kolom disesuaikan dengan skema migration Latihan 4b.
 */
class PortfolioController extends Controller
{
    /** GET /api/portfolio/profile */
    public function profile(): JsonResponse
    {
        $profile = Profile::first();

        if (! $profile) {
            return response()->json([
                'status'  => 'error',
                'message' => 'Data profil belum dikonfigurasi.',
                'data'    => null,
            ], 404);
        }

        return response()->json([
            'status'  => 'success',
            'message' => 'Data profil berhasil diambil.',
            'data'    => [
                'id'            => $profile->id,
                'full_name'     => $profile->full_name,
                'headline'      => $profile->headline,
                'bio'           => $profile->bio,
                'photo_url'     => $profile->photo_url,
                'cv_url'        => $profile->cv_url,
                'email'         => $profile->email,
                'phone'         => $profile->phone,
                'location'      => $profile->location,
                'github_url'    => $profile->github_url,
                'linkedin_url'  => $profile->linkedin_url,
                'instagram_url' => $profile->instagram_url,
            ],
        ]);
    }

    /** GET /api/portfolio/skills */
    public function skills(): JsonResponse
    {
        $skills = Skill::orderBy('category')->orderBy('name')->get();

        return response()->json([
            'status'  => 'success',
            'message' => 'Data skill berhasil diambil.',
            'total'   => $skills->count(),
            'data'    => $skills->map(fn ($skill) => [
                'id'       => $skill->id,
                'name'     => $skill->name,
                'category' => $skill->category,
                'level'    => $skill->level,
                'icon'     => $skill->icon,
            ]),
        ]);
    }

    /** GET /api/portfolio/projects — eager loading skills (cegah N+1) */
    public function projects(): JsonResponse
    {
        $projects = Project::with('skills')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'status'  => 'success',
            'message' => 'Data proyek berhasil diambil.',
            'total'   => $projects->count(),
            'data'    => $projects->map(fn ($project) => $this->formatProject($project)),
        ]);
    }

    /** GET /api/portfolio/projects/{slug} — 404 otomatis jika slug tidak ada */
    public function projectDetail(string $slug): JsonResponse
    {
        $project = Project::with('skills')->where('slug', $slug)->firstOrFail();

        return response()->json([
            'status'  => 'success',
            'message' => 'Detail proyek berhasil diambil.',
            'data'    => $this->formatProject($project),
        ]);
    }

    /** GET /api/portfolio/experiences */
    public function experiences(): JsonResponse
    {
        $experiences = Experience::orderByRaw('is_current DESC, start_date DESC')->get();

        return response()->json([
            'status'  => 'success',
            'message' => 'Data pengalaman berhasil diambil.',
            'total'   => $experiences->count(),
            'data'    => $experiences->map(fn ($exp) => [
                'id'           => $exp->id,
                'title'        => $exp->title,
                'organization' => $exp->organization,
                'type'         => $exp->type,
                'start_date'   => $exp->start_date,
                'end_date'     => $exp->end_date,
                'is_current'   => $exp->is_current,
                'description'  => $exp->description,
            ]),
        ]);
    }

    /** GET /api/portfolio/certificates */
    public function certificates(): JsonResponse
    {
        $certificates = Certificate::orderBy('issued_date', 'desc')->get();

        return response()->json([
            'status'  => 'success',
            'message' => 'Data sertifikat berhasil diambil.',
            'total'   => $certificates->count(),
            'data'    => $certificates->map(fn ($cert) => [
                'id'             => $cert->id,
                'title'          => $cert->title,
                'issuer'         => $cert->issuer,
                'issued_date'    => $cert->issued_date,
                'credential_url' => $cert->credential_url,
                'description'    => $cert->description,
            ]),
        ]);
    }

    /**
     * POST /api/portfolio/messages
     * Menerima dan memvalidasi pengiriman pesan kontak baru.
     *
     * @param StoreMessageRequest $request Form Request yang otomatis tervalidasi
     */
    public function storeMessage(StoreMessageRequest $request): JsonResponse
    {
        // 1. Ambil data yang SUDAH LOLOS validasi
        $validatedData = $request->validated();

        // 2. Sanitasi ekstra: hilangkan tag HTML untuk mencegah Stored XSS
        $cleanData = [
            'sender_name'  => strip_tags($validatedData['sender_name']),
            'sender_email' => filter_var($validatedData['sender_email'], FILTER_SANITIZE_EMAIL),
            'subject'      => strip_tags($validatedData['subject']),
            'body'         => strip_tags($validatedData['body']),
        ];

        // 3. Simpan ke database (is_read otomatis false dari default migrasi)
        $message = Message::create($cleanData);

        // 4. Respons sukses dengan HTTP 201 Created
        return response()->json([
            'status'  => 'success',
            'message' => 'Pesan Anda berhasil dikirim! Terima kasih telah menghubungi saya.',
            'data'    => [
                'id'           => $message->id,
                'sender_name'  => $message->sender_name,
                'sender_email' => $message->sender_email,
                'subject'      => $message->subject,
                'body'         => $message->body,
                'created_at'   => $message->created_at->isoFormat('D MMMM Y, HH:mm'),
            ],
        ], 201);
    }

    /** Format seragam satu proyek (dipakai list & detail). */
    private function formatProject(Project $project): array
    {
        return [
            'id'            => $project->id,
            'title'         => $project->title,
            'slug'          => $project->slug,
            'summary'       => $project->summary,
            'description'   => $project->description,
            'thumbnail_url' => $project->thumbnail_url,
            'demo_url'      => $project->demo_url,
            'github_url'    => $project->github_url,
            'is_featured'   => $project->is_featured,
            'skills'        => $project->skills->map(fn ($skill) => [
                'id'       => $skill->id,
                'name'     => $skill->name,
                'category' => $skill->category,
                'level'    => $skill->level,
            ]),
        ];
    }
}