<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

namespace local_retanipage_builder\route\controller;

use core\param;
use core\router\require_login;
use core\router\route;
use core\router\schema\parameters\path_parameter;
use core\router\schema\parameters\query_parameter;
use local_retanipage_builder\local\page_manager;
use local_retanipage_builder\local\page_view;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * Public URLs of builder pages.
 *
 * Moodle's router finds this class because it is in the route\controller namespace, and puts the component name in
 * front of every path here: /pages/{slug} is served at /local_retanipage_builder/pages/{slug} (behind /r.php/ unless
 * the web server sends unknown paths to r.php, see $CFG->routerconfigured).
 *
 * @package    local_retanipage_builder
 * @copyright  2026 Okeowo Aderemi
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class page_controller {
    use \core\router\route_controller;

    /** @var string Path of a page, after the component prefix; {slug} is the page's URL slug. */
    public const PATH = '/pages/{slug}';

    /**
     * Show a builder page.
     *
     * Login is not forced by the router: each page has its own audience, checked by page_view (guests are sent to
     * the login page when the page needs a login).
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param string $slug
     * @return ResponseInterface
     */
    #[route(
        path: self::PATH,
        method: ['GET'],
        title: 'View a page built with the page builder',
        pathtypes: [
            new path_parameter(
                name: 'slug',
                type: param::ALPHANUMEXT,
            ),
        ],
        queryparams: [
            new query_parameter(
                name: 'preview',
                type: param::BOOL,
                default: false,
            ),
        ],
        requirelogin: new require_login(
            requirelogin: false,
        ),
    )]
    public function view_page(
        ServerRequestInterface $request,
        ResponseInterface $response,
        string $slug,
    ): ResponseInterface {
        $page = page_manager::get_by_slug($slug);
        if (!$page) {
            return self::page_not_found($request, $response);
        }
        $preview = !empty($request->getQueryParams()['preview']);
        $response->getBody()->write(page_view::render($page, $slug, $preview));
        return $response;
    }
}
