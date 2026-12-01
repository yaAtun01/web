<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateMediaRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => 'sometimes|required|string|max:255',
            'path' => 'sometimes|required|string|max:255',
            'description' => 'sometimes|required|string',
            'rating' => 'sometimes|required|numeric|min:0|max:10',
            'episode' => 'sometimes|required|string|max:100',
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Nama media tidak boleh kosong.',
            'name.max' => 'Nama media maksimal 255 karakter.',
            'path.required' => 'Path media tidak boleh kosong.',
            'description.required' => 'Deskripsi tidak boleh kosong.',
            'rating.required' => 'Rating tidak boleh kosong.',
            'rating.numeric' => 'Rating harus berupa angka.',
            'rating.min' => 'Rating minimal 0.',
            'rating.max' => 'Rating maksimal 10.',
            'episode.required' => 'Episode tidak boleh kosong.',
            'episode.string' => 'Episode harus berupa teks.',
        ];
    }
}
