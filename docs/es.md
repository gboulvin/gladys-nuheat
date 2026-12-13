# NuHeat

Termostatos de suelo radiante NuHeat Signature: consigna, modo y temperatura. Los termostatos se controlan a través de la **nube de NuHeat** (cuenta MyNuHeat): no hay acceso local.

## Instalación

1. En Gladys, abra **Integraciones** y después la tienda de integraciones externas.
2. Busque **NuHeat** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **Correo** y **contraseña de MyNuHeat**: su cuenta MyNuHeat (https://www.mynuheat.com);
- **Números de serie de los termostatos**: uno o varios, separados por comas o espacios (impresos en el termostato y visibles en la aplicación MyNuHeat);
- **Retención temporal**: horas que se mantiene una consigna fijada desde Gladys antes de reanudar el programa (3 por defecto);
- **Intervalo de actualización**: frecuencia de lectura de la nube (300 s por defecto, mínimo 60 s).

Guarde y use **Probar la conexión**. La contraseña nunca se registra en los logs.

## Uso

En la pestaña **Descubrimiento**, busque y añada los termostatos. Cada uno tiene cuatro características: **temperatura**, **temperatura de consigna** (controlable), **modo** (0 = sigue el programa, 1 = retención temporal, 2 = retención permanente, controlable) y estado de **calefacción**. Fijar una consigna la mantiene temporalmente (o de forma permanente si el termostato ya está en retención permanente); el modo 0 reanuda el programa.

## Escenas y paneles

**Disparadores**: _Termostato sin conexión_, _Calefacción iniciada o detenida_ (filtrables por termostato y cambio).
**Acciones**: _Fijar la temperatura objetivo_, _Reanudar el programa_, _Actualizar los termostatos_.
**Widget** _Termostatos_: temperatura, consigna, estado de calefacción y modo de cada termostato, con un botón para reanudar el programa.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-nuheat/issues).
