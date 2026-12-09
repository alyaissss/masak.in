<?php

namespace Tests\Feature;

use App\Models\Kelas;
use App\Models\Pembayaran;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class LearnerPaymentUploadTest extends TestCase
{
    use RefreshDatabase;

    public function test_learner_can_upload_transfer_proof_and_sees_confirmation(): void
    {
        Storage::fake('public');

        $chef = User::create([
            'nama' => 'Chef Uji',
            'email' => 'chef@example.test',
            'password' => 'password',
            'role' => User::ROLE_CHEF,
        ]);
        $learner = User::create([
            'nama' => 'Peserta Uji',
            'email' => 'learner@example.test',
            'password' => 'password',
            'role' => User::ROLE_LEARNER,
        ]);
        $kelas = Kelas::create([
            'chef_id' => $chef->id,
            'nama_kelas' => 'Masakan Indonesia',
            'harga' => 125000,
            'status' => Kelas::STATUS_TERSEDIA,
        ]);

        $this->actingAs($learner)
            ->get(route('kelas.daftar', $kelas))
            ->assertOk()
            ->assertSee('value="bca"', false)
            ->assertSee('value="bri"', false)
            ->assertSee('value="mandiri"', false)
            ->assertSee('Transfer Bank BCA')
            ->assertSee('Transfer Bank BRI')
            ->assertSee('Transfer Bank Mandiri')
            ->assertSee('data-payment-proof-input', false)
            ->assertSee('data-payment-proof-preview', false)
            ->assertSee('data-network-submit', false)
            ->assertSee('data-network-status', false);

        $this->actingAs($learner)
            ->postJson(route('kelas.daftar.simpan', $kelas), [
                'metode' => 'bri',
                'no_referensi' => 'Nama Pengirim Uji',
                'bukti' => UploadedFile::fake()->image('bukti.png'),
            ])
            ->assertOk()
            ->assertJsonPath('redirect', route('learner.pembayaran.index'))
            ->assertJsonPath('message', 'Bukti pembayaran berhasil dikirim. Ruang belajar terbuka setelah admin mengonfirmasi pembayaran Anda.')
            ->assertJsonPath('state', 'success');

        $pembayaran = Pembayaran::firstOrFail();
        Storage::disk('public')->assertExists($pembayaran->bukti);

        $this->postJson(route('kelas.daftar.simpan', $kelas), [])
            ->assertOk()
            ->assertJsonPath('message', 'Anda sudah mendaftar pada kelas ini.')
            ->assertJsonPath('state', 'error');
        $this->assertSame(1, Pembayaran::count());

        $this->get(route('learner.pembayaran.index'))
            ->assertOk()
            ->assertSee('Transfer Bank BRI')
            ->assertSee('img-bukti-saya-'.$pembayaran->id);
    }
}
