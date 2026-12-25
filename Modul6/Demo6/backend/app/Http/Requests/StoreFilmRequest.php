<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validasi film untuk Creator Studio.
 * POST  -> field wajib (required)
 * PATCH/PUT -> field opsional (sometimes)
 * Poster: hanya gambar jpg/jpeg/png/webp, maksimal 5 MB (5120 KB)
 */
class StoreFilmRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $isUpdate = $this->isMethod('PATCH') || $this->isMethod('PUT');
        $req = $isUpdate ? 'sometimes' : 'required';

        return [
            'title'    => "$req|string|max:255",
            'duration' => "$req|integer|min:1",
            'rating'   => "$req|numeric|between:0,10",
            'genre'    => 'sometimes|string|max:100',
            'synopsis' => 'sometimes|nullable|string',
            'poster'   => 'sometimes|nullable|file|image|mimes:jpg,jpeg,png,webp|max:5120',
        ];
    }

    public function messages(): array
    {
        return [
            'title.required'    => 'Judul film wajib diisi',
            'duration.required' => 'Durasi film wajib diisi',
            'duration.min'      => 'Durasi harus lebih dari 0 menit',
            'rating.required'   => 'Rating film wajib diisi',
            'rating.between'    => 'Rating harus di antara 0.0 sampai 10.0',
            'poster.image'      => 'Poster harus berupa gambar',
            'poster.mimes'      => 'Format poster harus JPG, JPEG, PNG, atau WEBP',
            'poster.max'        => 'Ukuran poster maksimal 5 MB',
        ];
    }
}
