<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use App\Http\Controllers\Api\AdminProjectController;

class AdminProjectController extends Controller
{
    /** Aturan validasi yang sama untuk tambah (POST) dan ubah (PUT). */
    private function rules(): array
    {
        return [
            'title'         => ['required', 'string', 'max:150'],
            'summary'       => ['required', 'string', 'max:255'],
            'description'   => ['required', 'string', 'min:10'],
            'thumbnail_url' => ['nullable', 'url', 'max:255'],
            'demo_url'      => ['nullable', 'url', 'max:255'],
            'github_url'    => ['nullable', 'url', 'max:255'],
            'is_featured'   => ['nullable', 'boolean'],
            'skill_ids'     => ['nullable', 'array'],
            'skill_ids.*'   => ['integer', 'exists:skills,id'],
        ];
    }

    private function messages(): array
    {
        return [
            'title.required'       => 'Judul proyek wajib diisi.',
            'summary.required'     => 'Ringkasan proyek wajib diisi.',
            'description.required' => 'Deskripsi proyek wajib diisi.',
            'description.min'      => 'Deskripsi proyek minimal :min karakter.',
            'thumbnail_url.url'    => 'Tautan gambar harus berupa URL valid (http/https).',
            'demo_url.url'         => 'Tautan demo harus berupa URL valid (http/https).',
            'github_url.url'       => 'Tautan GitHub harus berupa URL valid (http/https).',
            'skill_ids.*.exists'   => 'Salah satu keahlian yang dipilih tidak ditemukan.',
        ];
    }

    /** Slug unik dari judul, ditambah akhiran -2, -3 jika sudah dipakai. */
    private function makeSlug(string $title): string
    {
        $base = Str::slug($title) ?: 'proyek';
        $slug = $base;
        $i = 2;
        while (Project::where('slug', $slug)->exists()) {
            $slug = $base . '-' . $i++;
        }
        return $slug;
    }

    /** Format satu proyek untuk respons admin. */
    private function format(Project $project): array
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
            'is_featured'   => (bool) $project->is_featured,
            'skill_ids'     => $project->skills->pluck('id')->values(),
            'skills'        => $project->skills->map(fn ($s) => ['id' => $s->id, 'name' => $s->name])->values(),
            'created_at'    => optional($project->created_at)->toIso8601String(),
        ];
    }

    private function notFound(): JsonResponse
    {
        return response()->json([
            'status'  => 'error',
            'message' => 'Data proyek tidak ditemukan.',
        ], 404);
    }

    /** GET /api/admin/projects */
    public function index(): JsonResponse
    {
        $projects = Project::with('skills')->orderBy('created_at', 'desc')->get();

        return response()->json([
            'status' => 'success',
            'total'  => $projects->count(),
            'data'   => $projects->map(fn ($p) => $this->format($p)),
        ], 200);
    }

    /** POST /api/admin/projects */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate($this->rules(), $this->messages());

        $skillIds = $data['skill_ids'] ?? [];
        unset($data['skill_ids']);

        $data['title']       = strip_tags($data['title']);
        $data['summary']     = strip_tags($data['summary']);
        $data['description'] = strip_tags($data['description']);
        $data['slug']        = $this->makeSlug($data['title']);
        $data['is_featured'] = (bool) ($data['is_featured'] ?? false);

        $project = Project::create($data);
        $project->skills()->sync($skillIds);
        $project->load('skills');

        return response()->json([
            'status'  => 'success',
            'message' => 'Proyek baru berhasil ditambahkan ke portofolio!',
            'data'    => $this->format($project),
        ], 201);
    }

    /** GET /api/admin/projects/{id} */
    public function show(int $id): JsonResponse
    {
        $project = Project::with('skills')->find($id);
        if (! $project) {
            return $this->notFound();
        }

        return response()->json([
            'status' => 'success',
            'data'   => $this->format($project),
        ], 200);
    }

    /** PUT /api/admin/projects/{id} */
    public function update(Request $request, int $id): JsonResponse
    {
        $project = Project::find($id);
        if (! $project) {
            return $this->notFound();
        }

        $data = $request->validate($this->rules(), $this->messages());

        $skillIds = $data['skill_ids'] ?? [];
        unset($data['skill_ids']);

        $data['title']       = strip_tags($data['title']);
        $data['summary']     = strip_tags($data['summary']);
        $data['description'] = strip_tags($data['description']);
        $data['is_featured'] = (bool) ($data['is_featured'] ?? false);
        // slug sengaja tidak diubah supaya tautan publik /projects/{slug} tetap valid

        $project->update($data);
        $project->skills()->sync($skillIds);
        $project->load('skills');

        return response()->json([
            'status'  => 'success',
            'message' => 'Data proyek berhasil diperbarui!',
            'data'    => $this->format($project),
        ], 200);
    }

    /** DELETE /api/admin/projects/{id} */
    public function destroy(int $id): JsonResponse
    {
        $project = Project::find($id);
        if (! $project) {
            return $this->notFound();
        }

        $title = $project->title;
        $project->skills()->detach();
        $project->delete();

        return response()->json([
            'status'  => 'success',
            'message' => "Proyek '{$title}' berhasil dihapus dari sistem.",
        ], 200);
    }
}