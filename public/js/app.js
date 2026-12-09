(function () {
    "use strict";
    var batasUkuranFile = 2 * 1024 * 1024;
    var networkStatus = document.querySelector("[data-network-status]");
    var networkStatusTimeout = null;
    var wasOffline = !navigator.onLine;

    function showNetworkStatus(message, state, autoHide) {
        if (!networkStatus) return;

        window.clearTimeout(networkStatusTimeout);
        networkStatus.textContent = message;
        networkStatus.dataset.state = state;
        networkStatus.hidden = false;
        if (autoHide) {
            networkStatusTimeout = window.setTimeout(function () {
                networkStatus.hidden = true;
            }, 5000);
        }
    }

    window.addEventListener("offline", function () {
        wasOffline = true;
        showNetworkStatus(
            "Koneksi terputus. Periksa jaringan internet Anda.",
            "offline",
        );
    });
    window.addEventListener("online", function () {
        if (!wasOffline) return;
        wasOffline = false;
        showNetworkStatus("Koneksi kembali tersedia.", "recovered", true);
    });
    if (wasOffline) {
        showNetworkStatus(
            "Koneksi terputus. Periksa jaringan internet Anda.",
            "offline",
        );
    }

    // Toast flash otomatis menghilang
    document.querySelectorAll("[data-autohide]").forEach(function (el) {
        setTimeout(function () {
            el.classList.add("toast-hilang");
            setTimeout(function () {
                el.remove();
            }, 400);
        }, 4500);
    });

    document.querySelectorAll("[data-password-toggle]").forEach(function (button) {
        var input = document.getElementById(button.getAttribute("aria-controls"));
        if (!input) return;

        button.addEventListener("click", function () {
            var tampil = input.type === "password";
            input.type = tampil ? "text" : "password";
            button.setAttribute("aria-pressed", String(tampil));
            button.setAttribute(
                "aria-label",
                tampil ? "Sembunyikan kata sandi" : "Tampilkan kata sandi",
            );
            button.dataset.visible = String(tampil);
            input.focus();
        });
    });

    var scrollProgress = document.querySelector(".scroll-progress span");
    var scrollTopButton = document.querySelector("[data-scroll-top]");
    if (scrollProgress && scrollTopButton) {
        var scrollUpdatePending = false;

        function updateScrollControls() {
            var scrollableHeight =
                document.documentElement.scrollHeight - window.innerHeight;
            var progress =
                scrollableHeight > 0
                    ? Math.min(window.scrollY / scrollableHeight, 1)
                    : 0;
            scrollProgress.style.transform = "scaleX(" + progress + ")";
            scrollTopButton.hidden = window.scrollY < 320;
            scrollUpdatePending = false;
        }

        function scheduleScrollUpdate() {
            if (scrollUpdatePending) return;
            scrollUpdatePending = true;
            window.requestAnimationFrame(updateScrollControls);
        }

        window.addEventListener("scroll", scheduleScrollUpdate, {
            passive: true,
        });
        window.addEventListener("resize", scheduleScrollUpdate);
        scrollTopButton.addEventListener("click", function () {
            window.scrollTo({
                top: 0,
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                    .matches
                    ? "auto"
                    : "smooth",
            });
        });
        scheduleScrollUpdate();
    }

    // Konfirmasi sebelum formulir yang mengubah data dikirim.
    var confirmationDialog = document.getElementById("dialog-konfirmasi");
    var confirmationMessage = document.getElementById("pesan-konfirmasi");
    var confirmationCancel = document.querySelector("[data-konfirmasi-batal]");
    var confirmationContinue = document.querySelector("[data-konfirmasi-lanjut]");
    var pendingForm = null;
    var pendingSubmitter = null;

    function actionLabel(submitter) {
        return submitter
            ? (submitter.textContent || submitter.value || "")
                  .replace(/\s+/g, " ")
                  .trim()
            : "";
    }

    function hasUncroppedImage(form) {
        if (!form.matches("[data-image-crop-form]") || form.dataset.cropReady)
            return false;
        return Array.prototype.some.call(
            form.querySelectorAll("[data-image-crop]"),
            function (input) {
                return input.files && input.files.length > 0;
            },
        );
    }

    var validationDialog = document.getElementById("dialog-validasi");
    var validationTitle = document.getElementById("judul-validasi");
    var validationMessage = document.getElementById("pesan-validasi");
    var validationClose = document.querySelector("[data-validasi-tutup]");

    function showValidationMessage(field) {
        var label =
            field.labels && field.labels.length
                ? field.labels[0].textContent
                      .replace(/\s+/g, " ")
                      .trim()
                      .replace(/\s*\*$/, "")
                : "Kolom ini";
        var formMessage =
            field.form && field.form.getAttribute("data-validation-message");
        var formTitle =
            field.form && field.form.getAttribute("data-validation-title");
        var message =
            formMessage ||
            (field.validity.valueMissing
                ? label + " wajib diisi. Lengkapi data sebelum menyimpan."
                : "Periksa kembali " + label + " sebelum menyimpan.");
        if (validationTitle) {
            validationTitle.textContent = formTitle || "Data belum lengkap";
        }
        if (validationMessage) validationMessage.textContent = message;

        if (
            validationDialog &&
            typeof validationDialog.showModal === "function"
        ) {
            if (!validationDialog.open) validationDialog.showModal();
            return;
        }

        window.alert(message);
    }

    function showFileSizeMessage(input, file) {
        input.value = "";
        var message =
            'File "' +
            file.name +
            '" melebihi batas maksimal 2 MB. Silakan pilih file yang lebih kecil.';

        if (validationTitle) {
            validationTitle.textContent = "Ukuran file melebihi 2 MB";
        }
        if (validationMessage) validationMessage.textContent = message;

        if (
            validationDialog &&
            typeof validationDialog.showModal === "function"
        ) {
            if (!validationDialog.open) validationDialog.showModal();
            return;
        }

        window.alert(message);
    }

    document.querySelectorAll('input[type="file"]').forEach(function (input) {
        input.addEventListener("change", function () {
            var file =
                input.files &&
                Array.prototype.find.call(input.files, function (selectedFile) {
                    return selectedFile.size > batasUkuranFile;
                });
            if (file) showFileSizeMessage(input, file);
        });
    });

    document.addEventListener(
        "click",
        function (event) {
            var target = event.target;
            if (!target || typeof target.closest !== "function") return;

            var submitter = target.closest(
                'button[type="submit"], input[type="submit"], button:not([type])',
            );
            if (!submitter || submitter.disabled || !submitter.form) return;

            var form = submitter.form;
            if (form.method.toUpperCase() === "GET") return;

            var oversizedInput = Array.prototype.find.call(
                form.elements,
                function (field) {
                    return (
                        field.type === "file" &&
                        field.files &&
                        Array.prototype.some.call(field.files, function (file) {
                            return file.size > batasUkuranFile;
                        })
                    );
                },
            );
            if (oversizedInput) {
                var oversizedFile = Array.prototype.find.call(
                    oversizedInput.files,
                    function (file) {
                        return file.size > batasUkuranFile;
                    },
                );
                event.preventDefault();
                event.stopImmediatePropagation();
                showFileSizeMessage(oversizedInput, oversizedFile);
                return;
            }

            var invalidField = Array.prototype.find.call(
                form.elements,
                function (field) {
                    return field.willValidate && !field.validity.valid;
                },
            );
            if (!invalidField) return;

            event.preventDefault();
            event.stopImmediatePropagation();
            invalidField.focus();
            showValidationMessage(invalidField);
        },
        true,
    );

    document.addEventListener(
        "invalid",
        function (event) {
            var field = event.target;
            if (!field.form) return;

            event.preventDefault();
            showValidationMessage(field);
        },
        true,
    );

    if (validationClose) {
        validationClose.addEventListener("click", function () {
            validationDialog.close();
        });
    }
    if (validationDialog) {
        validationDialog.addEventListener("click", function (event) {
            if (event.target === validationDialog) validationDialog.close();
        });
    }

    document.addEventListener(
        "submit",
        function (event) {
            var form = event.target;
            if (
                !form ||
                form.tagName !== "FORM" ||
                form.method.toUpperCase() === "GET"
            )
                return;

            if (!navigator.onLine) {
                event.preventDefault();
                event.stopImmediatePropagation();
                showNetworkStatus(
                    "Koneksi terputus. Formulir belum dikirim; data dan bukti tetap ada di halaman ini.",
                    "offline",
                );
                return;
            }

            if (form.hasAttribute("data-confirm-skip")) return;

            if (form.dataset.confirmationApproved === "true") {
                if (!hasUncroppedImage(form))
                    delete form.dataset.confirmationApproved;
                return;
            }

            var submitter = event.submitter || null;
            var label = actionLabel(submitter);
            var message =
                form.getAttribute("data-confirm") ||
                (label
                    ? 'Anda akan melakukan tindakan “' +
                      label +
                      '”. Pastikan informasi sudah benar sebelum melanjutkan.'
                    : "Anda akan mengirim formulir ini. Pastikan informasi sudah benar sebelum melanjutkan.");

            if (
                !confirmationDialog ||
                typeof confirmationDialog.showModal !== "function"
            ) {
                if (!window.confirm(message)) {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                }
                return;
            }

            event.preventDefault();
            event.stopImmediatePropagation();
            pendingForm = form;
            pendingSubmitter = submitter;
            confirmationMessage.textContent = message;
            if (!confirmationDialog.open) confirmationDialog.showModal();
        },
        true,
    );

    if (confirmationCancel) {
        confirmationCancel.addEventListener("click", function () {
            pendingForm = null;
            pendingSubmitter = null;
            confirmationDialog.close();
        });
    }
    if (confirmationContinue) {
        confirmationContinue.addEventListener("click", function () {
            var form = pendingForm;
            var submitter = pendingSubmitter;
            pendingForm = null;
            pendingSubmitter = null;
            confirmationDialog.close();
            if (!form) return;

            form.dataset.confirmationApproved = "true";
            if (submitter && submitter.form === form)
                form.requestSubmit(submitter);
            else
                form.requestSubmit();
        });
    }
    if (confirmationDialog) {
        confirmationDialog.addEventListener("click", function (event) {
            if (event.target === confirmationDialog) {
                pendingForm = null;
                pendingSubmitter = null;
                confirmationDialog.close();
            }
        });
        confirmationDialog.addEventListener("cancel", function () {
            pendingForm = null;
            pendingSubmitter = null;
        });
    }

    document.querySelectorAll("[data-network-submit]").forEach(function (form) {
        form.addEventListener("submit", function (event) {
            event.preventDefault();
            if (form.dataset.networkSubmitting === "true") return;

            var submitButtons = Array.prototype.slice.call(
                form.querySelectorAll('button[type="submit"], input[type="submit"]'),
            );
            var previousDisabledStates = submitButtons.map(function (button) {
                var wasDisabled = button.disabled;
                button.disabled = true;
                return wasDisabled;
            });
            form.dataset.networkSubmitting = "true";
            showNetworkStatus(
                "Mengirim bukti pembayaran. Jangan tutup halaman ini.",
                "sending",
            );

            fetch(form.action, {
                method: form.method.toUpperCase(),
                body: new FormData(form),
                credentials: "same-origin",
                headers: { Accept: "application/json" },
            })
                .then(function (response) {
                    if (response.redirected) {
                        window.location.assign(response.url);
                        return;
                    }
                    if (!response.ok) {
                        return response
                            .json()
                            .then(function (result) {
                                var validationErrors = result.errors
                                    ? Object.keys(result.errors).map(function (key) {
                                          return result.errors[key][0];
                                      })
                                    : [];
                                showNetworkStatus(
                                    validationErrors.length
                                        ? validationErrors[0]
                                        : "Server belum mengonfirmasi pengiriman. Bukti masih ada di formulir; periksa status pembayaran sebelum mencoba lagi.",
                                    "error",
                                );
                            })
                            .catch(function () {
                                showNetworkStatus(
                                    "Server belum mengonfirmasi pengiriman. Bukti masih ada di formulir; periksa status pembayaran sebelum mencoba lagi.",
                                    "error",
                                );
                            });
                    }

                    return response.json().then(function (result) {
                        if (result.redirect) {
                            showNetworkStatus(result.message, result.state, true);
                            window.setTimeout(function () {
                                window.location.assign(result.redirect);
                            }, 1200);
                            return;
                        }
                        showNetworkStatus(
                            "Server belum mengonfirmasi pengiriman. Bukti masih ada di formulir; periksa status pembayaran sebelum mencoba lagi.",
                            "error",
                        );
                    });
                })
                .catch(function () {
                    showNetworkStatus(
                        "Pengiriman terganggu karena koneksi terputus. Bukti masih ada di formulir; pulihkan koneksi lalu coba lagi.",
                        "error",
                    );
                })
                .finally(function () {
                    delete form.dataset.networkSubmitting;
                    submitButtons.forEach(function (button, index) {
                        button.disabled = previousDisabledStates[index];
                    });
                });
        });
    });

    // Modal bukti transfer (native <dialog>)
    document.querySelectorAll("[data-modal-open]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            var dialog = document.getElementById(
                btn.getAttribute("data-modal-open"),
            );
            if (dialog && typeof dialog.showModal === "function")
                dialog.showModal();
        });
    });
    document
        .querySelectorAll("dialog.modal [data-tutup]")
        .forEach(function (btn) {
            btn.addEventListener("click", function () {
                var dialog = btn.closest("dialog");
                if (dialog) dialog.close();
            });
        });

    document.querySelectorAll("[data-payment-proof-input]").forEach(function (input) {
        var preview = input
            .closest(".field")
            .querySelector("[data-payment-proof-preview]");
        var image = preview.querySelector("[data-payment-proof-image]");
        var name = preview.querySelector("[data-payment-proof-name]");
        var objectUrl = null;

        input.addEventListener("change", function () {
            var file = input.files && input.files[0];
            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
                objectUrl = null;
            }
            if (!file) {
                preview.hidden = true;
                image.hidden = true;
                image.removeAttribute("src");
                name.textContent = "";
                return;
            }

            preview.hidden = false;
            name.textContent = "Bukti dipilih: " + file.name;
            image.hidden =
                !file.type.startsWith("image/") &&
                !/\.(jpe?g|png)$/i.test(file.name);
            image.removeAttribute("src");
            if (image.hidden) return;

            image.onerror = function () {
                image.hidden = true;
                name.textContent =
                    "Pratinjau foto tidak dapat ditampilkan. Pastikan berkas berupa JPG atau PNG.";
            };
            objectUrl = URL.createObjectURL(file);
            image.src = objectUrl;
        });
    });

    document.querySelectorAll("[data-print-nota]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            var nota = btn.closest(".nota-transaksi");
            if (!nota) return;
            nota.setAttribute("data-printing", "true");
            window.print();
        });
    });
    window.addEventListener("afterprint", function () {
        document
            .querySelectorAll(".nota-transaksi[data-printing]")
            .forEach(function (nota) {
                nota.removeAttribute("data-printing");
            });
    });

    // Foto unggahan dipotong ke rasio 16:9 sebelum dikirim.
    document.querySelectorAll("[data-image-crop]").forEach(function (input) {
        var field = input.closest(".image-upload");
        var form = input.closest("form[data-image-crop-form]");
        if (!form) return;
        var editor = field.querySelector("[data-crop-editor]");
        var frame = field.querySelector("[data-crop-frame]");
        var preview = field.querySelector("[data-crop-preview]");
        var zoom = field.querySelector("[data-crop-zoom]");
        var horizontal = field.querySelector("[data-crop-horizontal]");
        var vertical = field.querySelector("[data-crop-vertical]");
        var zoomValue = field.querySelector("[data-crop-zoom-value]");
        var status = field.querySelector("[data-crop-status]");
        var error = field.querySelector("[data-crop-error]");
        var currentImage = field.querySelector(".image-upload-current");
        var objectUrl = null;

        function updatePreview() {
            if (!preview.naturalWidth || !frame.clientWidth) return;

            var scale =
                Math.max(
                    frame.clientWidth / preview.naturalWidth,
                    frame.clientHeight / preview.naturalHeight,
                ) * Number(zoom.value);
            var width = preview.naturalWidth * scale;
            var height = preview.naturalHeight * scale;
            var overflowX = Math.max(0, width - frame.clientWidth);
            var overflowY = Math.max(0, height - frame.clientHeight);

            preview.style.width = width + "px";
            preview.style.height = height + "px";
            preview.style.left =
                (-overflowX * Number(horizontal.value)) / 100 + "px";
            preview.style.top =
                (-overflowY * Number(vertical.value)) / 100 + "px";
            zoomValue.textContent = Math.round(Number(zoom.value) * 100) + "%";
        }

        [zoom, horizontal, vertical].forEach(function (control) {
            control.addEventListener("input", updatePreview);
        });

        input.addEventListener("change", function () {
            var file = input.files && input.files[0];
            if (!file) return;

            if (objectUrl) URL.revokeObjectURL(objectUrl);
            objectUrl = URL.createObjectURL(file);
            form.dataset.cropReady = "";
            error.hidden = true;
            error.textContent = "";
            status.textContent =
                "Sesuaikan area foto menggunakan pengaturan di bawah.";
            zoom.value = "1";
            horizontal.value = "50";
            vertical.value = "50";
            editor.hidden = false;
            if (currentImage) currentImage.hidden = true;
            preview.onload = updatePreview;
            preview.onerror = function () {
                error.textContent =
                    "Foto tidak dapat dibuka. Silakan pilih berkas gambar lain.";
                error.hidden = false;
            };
            preview.src = objectUrl;
        });

        form.addEventListener("submit", function (event) {
            if (form.dataset.cropReady === "true") {
                delete form.dataset.cropReady;
                return;
            }

            var inputs = Array.prototype.filter.call(
                form.querySelectorAll("[data-image-crop]"),
                function (candidate) {
                    return candidate.files && candidate.files.length;
                },
            );
            if (!inputs.length) return;
            event.preventDefault();

            if (form.dataset.cropProcessing === "true") return;
            form.dataset.cropProcessing = "true";
            Promise.all(inputs.map(cropFile))
                .then(function (files) {
                    files.forEach(function (file, index) {
                        var transfer = new DataTransfer();
                        transfer.items.add(file);
                        inputs[index].files = transfer.files;
                    });
                    form.dataset.cropProcessing = "";
                    form.dataset.cropReady = "true";
                    var submitter = event.submitter;
                    if (submitter) form.requestSubmit(submitter);
                    else form.requestSubmit();
                })
                .catch(function (cause) {
                    form.dataset.cropProcessing = "";
                    var target = inputs[0]
                        .closest(".image-upload")
                        .querySelector("[data-crop-error]");
                    target.textContent =
                        cause.message ||
                        "Foto gagal diproses. Silakan coba lagi.";
                    target.hidden = false;
                });
        });

        function cropFile(cropInput) {
            var cropField = cropInput.closest(".image-upload");
            var image = cropField.querySelector("[data-crop-preview]");
            var cropZoom = Number(
                cropField.querySelector("[data-crop-zoom]").value,
            );
            var cropX =
                Number(
                    cropField.querySelector("[data-crop-horizontal]").value,
                ) / 100;
            var cropY =
                Number(cropField.querySelector("[data-crop-vertical]").value) /
                100;
            var original = cropInput.files[0];

            if (!image.naturalWidth || !image.naturalHeight) {
                return Promise.reject(
                    new Error(
                        "Foto belum siap diproses. Silakan pilih ulang fotonya.",
                    ),
                );
            }
            if (typeof DataTransfer === "undefined") {
                return Promise.reject(
                    new Error(
                        "Browser tidak mendukung pemotongan foto. Gunakan browser versi terbaru.",
                    ),
                );
            }

            var aspect = 16 / 9;
            var baseWidth = Math.min(
                image.naturalWidth,
                image.naturalHeight * aspect,
            );
            var baseHeight = baseWidth / aspect;
            var cropWidth = baseWidth / cropZoom;
            var cropHeight = baseHeight / cropZoom;
            var sourceX = (image.naturalWidth - cropWidth) * cropX;
            var sourceY = (image.naturalHeight - cropHeight) * cropY;
            var canvas = document.createElement("canvas");
            canvas.width = 1280;
            canvas.height = 720;

            var context = canvas.getContext("2d");
            if (!context)
                return Promise.reject(
                    new Error("Foto gagal diproses. Silakan coba lagi."),
                );
            context.imageSmoothingQuality = "high";
            context.drawImage(
                image,
                sourceX,
                sourceY,
                cropWidth,
                cropHeight,
                0,
                0,
                canvas.width,
                canvas.height,
            );

            return new Promise(function (resolve, reject) {
                canvas.toBlob(
                    function (blob) {
                        if (!blob) {
                            reject(
                                new Error(
                                    "Foto gagal diproses. Silakan coba lagi.",
                                ),
                            );
                            return;
                        }
                        var filename =
                            original.name.replace(/\.[^.]+$/, "") || "foto";
                        resolve(
                            new File([blob], filename + "-16x9.jpg", {
                                type: "image/jpeg",
                            }),
                        );
                    },
                    "image/jpeg",
                    0.82,
                );
            });
        }
    });

    // Tab (ruang belajar / detail kelas)
    document.querySelectorAll("[data-tabs]").forEach(function (grup) {
        var buttons = Array.prototype.slice.call(
            grup.querySelectorAll("[data-tab]"),
        );
        var panels = Array.prototype.slice.call(
            grup.querySelectorAll("[data-tab-panel]"),
        );

        function pilihTab(btn, simpanUrl) {
            var target = btn.getAttribute("data-tab");
            buttons.forEach(function (button) {
                button.classList.toggle("aktif", button === btn);
            });
            panels.forEach(function (panel) {
                panel.hidden = panel.getAttribute("data-tab-panel") !== target;
            });

            if (simpanUrl && window.history && window.history.replaceState) {
                var url = new URL(window.location.href);
                url.searchParams.set("tab", target);
                window.history.replaceState(
                    null,
                    "",
                    url.pathname + url.search + url.hash,
                );
            }
        }

        var tabAwal = new URLSearchParams(window.location.search).get("tab");
        var tombolAwal = buttons.find(function (btn) {
            return btn.getAttribute("data-tab") === tabAwal;
        });
        if (tombolAwal) pilihTab(tombolAwal, false);

        buttons.forEach(function (btn) {
            btn.addEventListener("click", function () {
                pilihTab(btn, true);
            });
        });
    });
})();
