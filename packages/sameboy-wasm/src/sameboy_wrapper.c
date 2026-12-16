#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "gb.h"

#define SB_MAX_ROM_SIZE (8u * 1024u * 1024u)
#define SB_MIN_ROM_SIZE 0x150u
#define SB_ERROR_BUF_SIZE 256u

struct sb_instance {
    GB_gameboy_t *gb;
    bool rom_loaded;
};

typedef struct sb_instance sb_instance_t;

static char sb_last_error[SB_ERROR_BUF_SIZE] = {0};

static void sb_set_error(const char *msg) {
    if (!msg) {
        sb_last_error[0] = '\0';
        return;
    }
    snprintf(sb_last_error, sizeof(sb_last_error), "%s", msg);
}

static void sb_clear_error(void) {
    sb_last_error[0] = '\0';
}

static bool sb_validate_rom_header(const uint8_t *data, size_t size) {
    if (!data || size < SB_MIN_ROM_SIZE || size > SB_MAX_ROM_SIZE) {
        return false;
    }

    uint8_t checksum = 0;
    for (size_t addr = 0x0134; addr <= 0x014C; addr++) {
        checksum = (uint8_t)(checksum - data[addr] - 1);
    }

    return checksum == data[0x014D];
}

sb_instance_t *sb_create(void) {
    sb_clear_error();

    sb_instance_t *instance = (sb_instance_t *)calloc(1, sizeof(sb_instance_t));
    if (!instance) {
        sb_set_error("Failed to allocate emulator wrapper");
        return NULL;
    }

    GB_gameboy_t *gb = GB_alloc();
    if (!gb) {
        free(instance);
        sb_set_error("Failed to allocate SameBoy core");
        return NULL;
    }

    GB_init(gb, GB_MODEL_CGB_E);
    instance->gb = gb;
    instance->rom_loaded = false;
    return instance;
}

void sb_destroy(sb_instance_t *instance) {
    if (!instance) {
        return;
    }

    if (instance->gb) {
        GB_free(instance->gb);
        GB_dealloc(instance->gb);
        instance->gb = NULL;
    }

    instance->rom_loaded = false;
    free(instance);
    sb_clear_error();
}

const char *sb_get_last_error(void) {
    return sb_last_error;
}

int sb_load_rom(sb_instance_t *instance, const uint8_t *data, size_t size) {
    sb_clear_error();

    if (!instance || !instance->gb) {
        sb_set_error("Emulator instance is not initialized");
        return -1;
    }

    if (!data || size == 0) {
        sb_set_error("ROM file is empty");
        return -2;
    }

    if (size < SB_MIN_ROM_SIZE) {
        sb_set_error("File is too small to be a valid Game Boy ROM");
        return -3;
    }

    if (size > SB_MAX_ROM_SIZE) {
        sb_set_error("ROM file exceeds maximum supported size (8 MB)");
        return -4;
    }

    if (!sb_validate_rom_header(data, size)) {
        sb_set_error("Invalid Game Boy ROM header checksum");
        return -5;
    }

    GB_load_rom_from_buffer(instance->gb, data, size);
    instance->rom_loaded = true;
    return 0;
}
