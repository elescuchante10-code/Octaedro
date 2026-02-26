<?php

require_once('FormProcessor.php');

$form = array(
    'subject' => 'Nuevo mensaje Escribe tu futuro',
    'email_message' => 'Escribele a tu yo del futuro',
    'success_redirect' => '',
    'sendIpAddress' => true,
    'email' => array(
    'from' => 'Servicios@octaedro.co',
    'to' => 'Servicios@octaedro.co'
    ),
    'fields' => array(
    'name' => array(
    'order' => 1,
    'type' => 'string',
    'label' => 'Nombre',
    'required' => true,
    'errors' => array(
    'required' => 'Field \'Nombre\' is required.'
    )
    ),
    'message' => array(
    'order' => 2,
    'type' => 'string',
    'label' => 'Mensaje',
    'required' => true,
    'errors' => array(
    'required' => 'Field \'Mensaje\' is required.'
    )
    ),
    'email' => array(
    'order' => 3,
    'type' => 'email',
    'label' => 'Email',
    'required' => true,
    'errors' => array(
    'required' => 'Field \'Email\' is required.'
    )
    ),
    )
    );

    $processor = new FormProcessor();
    $processor->process($form);

    ?>