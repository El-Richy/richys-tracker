package com.richys.tracker;

import android.Manifest;
import android.os.Bundle;
import android.os.Environment;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.BridgeActivity;
import java.io.File;

public class MainActivity extends BridgeActivity {
    private final ActivityResultLauncher<String> notificationPermissionLauncher =
        registerForActivityResult(
            new ActivityResultContracts.RequestPermission(),
            ReminderPlugin::onNotificationPermissionResult
        );

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GallerySavePlugin.class);
        registerPlugin(ReminderPlugin.class);
        super.onCreate(savedInstanceState);
        if (savedInstanceState == null) deleteCameraLeftovers();
    }

    /** Capacitor deja aquí el original de cada foto de la cámara; el diario ya guardó su copia. */
    private void deleteCameraLeftovers() {
        File folder = getExternalFilesDir(Environment.DIRECTORY_PICTURES);
        File[] photos = folder == null ? null : folder.listFiles();
        if (photos == null) return;
        for (File photo : photos) photo.delete();
    }

    void requestNotificationPermission() {
        notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS);
    }
}
