# Regla de Gestión de Dependencias

## Restricción de Versiones
NUNCA utilizar el signo elevado (`^`) en las versiones de las dependencias o devDependencies en los archivos `package.json`.

### Razón
Se deben fijar las versiones exactas para garantizar la consistencia entre entornos de desarrollo, producción y CI/CD, evitando actualizaciones automáticas inesperadas que puedan introducir errores o incompatibilidades.

### Ejemplo
**Incorrecto:**
```json
"dependencies": {
  "axios": "^1.15.2"
}
```

**Correcto:**
```json
"dependencies": {
  "axios": "1.15.2"
}
```
